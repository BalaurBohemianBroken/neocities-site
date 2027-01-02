// TODO: The rounded corners don't match the cards.
class BCardSlot extends BMOH {
    static _border_thickness = 2;
    static _borderNormal = "rgb(38, 30, 87)";
    static _borderMagnet = "rgb(87, 65, 30)";
    static _borderLock = "rgb(95, 0, 0)";

    static get width() {
        return BCard.width + BCardSlot._border_thickness * 2;
    }
    static get height() {
        return BCard.height + BCardSlot._border_thickness * 2;
    }

    slotName = null;
    nameElement = null;
    
    typeLimits = null;  // A default type of filter. When set, only these types are allowed
    // TODO: Ensure that if a disposition changes, it gets checked against its slot for validity. Or make it a rule dispositions can't change in slot.
    dispositionLimit = null;  // What dispositions are required to fulfil this slot.
    filters = new Set();  // (card) => bool. true for "allowed"
    dontCallGrabbedCard = false;  // little hack to let me handle cleaning up these things without it causing side effects.
    onGrabbedCard = new Set();  // (slot, new_card, old_card) => null
    _grabbedCard = null;  // Set by the card.
    get grabbedCard() {
        return this._grabbedCard;
    }
    set grabbedCard(card) {
        let old = this._grabbedCard;
        this._grabbedCard = card;
        if (this.dontCallGrabbedCard)
            return;
        for (const event of this.onGrabbedCard) {
            event(this, card, old);
        }
    }
    
    // Magnet slots try to grab the first viable card when OnProgress ticks over.
    // Lock tries to grab on every frame, and cards cannot be removed from a lock. Lock implies magnet.
    _magnet = false;
    get magnet() { return this._magnet; }
    set magnet(state) { this._magnet = state; this._UpdateBorder(); }
    _lock = false;
    get lock() { return this._lock;}
    set lock(state) { this._lock = state; this._UpdateBorder(); }

    constructor(type_limits = null, disposition_limits = null) {
        super();
        this.style.display = "inline-block";
        this.style.position = "absolute";
        this.style.alignContent = "center";
        this.positionedAbsolute = false;
        this.width = BCardSlot.width;
        this.height = BCardSlot.height;
        
        this.style.borderRadius = "10px";
        this.style.border = `${BCardSlot._border_thickness}px solid ${BCardSlot._borderNormal}`;
        this.style.backgroundColor = "#1d0d36";
        
        this.typeLimits = type_limits;
        this.dispositionLimit = disposition_limits;
        this.GenericCollider("CardSlot");
        this.SetEnabled(false);
        
        MOH.update.add(this);
    }
    
    OnProgress() {
        if (this.magnet)
            this.TryMagnet();
    }
    
    Update() {
        if (this.lock)
            this.TryMagnet();
    }
    
    Destroy() {
        try {
            MOH.update.delete(this);
            this.collider.Destroy();
            this.onGrabbedCard = null;
            this.filters = null;
            
            if (this.grabbedCard) {
                let gc = this.grabbedCard;
                this.ReleaseCard();
                gc.MoveToSpawn();
                gc.OnUseCard();
            }
        }
        catch (e) {
            console.warn(e);
        }
    }
    
    // Check if it is allowed; if so, kick the card to spawn.
    // Returns whether this slot is now empty.
    // Force makes it work even on a locked slot.
    TryEjectCard(force = false) {
        if (this.grabbedCard == null) {
            return true;
        }
        if (!force && this.lock) {
            return false;
        }
        let ejected = this.grabbedCard; 
        this.ReleaseCard();
        ejected.MoveToSpawn();
        return true;
    }
    
    // Similar to eject, except it always succeeds and does not set a position.
    ReleaseCard() {
        if (this.grabbedCard === null)
            return;
        this.grabbedCard.LeaveSlot();
    }
    
    AddName(text) {
        if (this.nameElement === null) {
            this.nameElement = document.createElement("p");
            this.nameElement.classList.add("SlotName");
            this.nameElement.style.textAlign = "center";
            this.appendChild(this.nameElement);
        }
        this.slotName = text;
        this.nameElement.innerText = text;
    }
    
    CanEnterSlot(card) {
        if (!this._enabled)
            return false;
        
        if (!this._CardMatchingType(card))
            return false;
        
        for (const filter of this.filters) {
            if (!filter(card))
                return false;
        }
        return true;
    }
    
    _CardMatchingType(card) {
        if (this.typeLimits === null)  // No limits
            return false;
        
        if (card instanceof CardDisposition && this.dispositionLimit !== null) {
            let matched = false;
            for (const d of this.dispositionLimit) {
                if (card.NextDisposition() instanceof d) {
                    matched = true;
                    break;
                }
            }
            if (!matched)
                return false;
        }
        
        // Whitelist
        for (const t of this.typeLimits) {
            if (card instanceof t)
                return true;
        }
        return false;
    }
    
    TryMagnet() {
        if (!this._enabled || this.grabbedCard !== null)
            return false;
        let slotted_cards = []  // Cards that are currently in a slot. These are a last resort. Lets players store cards.
        // Magneting pulls the first valid card.
        // Returns if a card was grabbed.
        // TODO: Test magnet priority works!!
        for (const card of BCard.cardRegistry) {
            // Cards in slots are a last resort.
            if (card.inCardSlot !== null) {
                let slot = card.inCardSlot;
                if (slot.lock)  // Don't rip from lock slots.
                    continue;
                if (!this.lock && slot.magnet)  // Only pull from a magnet slot if we are a lock slot.
                    continue;
                slotted_cards.push(card);
                continue;
            }
            // Checks for entering slots is mostly on the card itself, so we let the card handle whether it can.
            if (card.TryEnterSlot(this))
                return true;
        }
        for (const card of slotted_cards) {
            if (card.TryEnterSlot(this))
                return true;
        }
        return false;
    }

    _UpdateBorder() {
        let col;
        if (this.lock)
            col = BCardSlot._borderLock;
        else if (this.magnet)
            col = BCardSlot._borderMagnet;
        else
            col = BCardSlot._borderNormal;
        this.style.border = `${BCardSlot._border_thickness}px solid ${col}`;
    }
}
customElements.define("b-card-slot", BCardSlot);