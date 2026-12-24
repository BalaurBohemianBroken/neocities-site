// TODO: The rounded corners don't match the cards.
class BCardSlot extends BMOH {
    static _border_thickness = 2;

    static get width() {
        return BCard.width + BCardSlot._border_thickness * 2;
    }
    static get height() {
        return BCard.height + BCardSlot._border_thickness * 2;
    }

    slotName = null;
    nameElement = null;
    collider = null;
    
    filters = new Set();  // (card) => bool. true for "allowed"
    onGrabbedCard = new Set();  // (slot, card) => null
    _grabbedCard = null;  // Set by the card.
    get grabbedCard() {
        return this._grabbedCard;
    }
    set grabbedCard(card) {
        this._grabbedCard = card;
        for (const event of this.onGrabbedCard) {
            event(this, card);
        }
    }
    
    // Magnet slots try to grab the first viable card.
    // Once grabbed, a card cannot be removed from a magnet slot.
    magnet = false;

    constructor() {
        super();
        this.style.display = "inline-block";
        this.style.position = "absolute";
        this.style.alignContent = "center";
        // parent.appendChild(this);
        // TODO: Because I position these based on the DOM, I'm unable to get where cards should move to if this card slot isn't selected.
        //   I need to switch to storing the absolute position of card slots somewhere.
        this.positionedAbsolute = false;
        // this.position = position;
        this.width = BCardSlot.width;
        this.height = BCardSlot.height;
        // this.AlignCenter();
        
        this.style.borderRadius = "10px";
        // this.style.position = "absolute";
        this.style.border = `${BCardSlot._border_thickness}px solid #261e57`;
        this.style.backgroundColor = "#1d0d36";
        
        MOH.update.add(this);
    }
    
    SetVisible(state) {
        if (state) {
            if (this.collider === null)
                this.GenericCollider("CardSlot");
        }
        else {
            if (this.collider !== null) {
                this.collider.Destroy();
                this.collider = null;
            }
        }
    }
    
    Update() {
        if (this.magnet && this.grabbedCard === null) {
            this.TryMagnet()
        }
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
            }
        }
        catch (e) {
            console.warn(e);
        }
    }
    
    // Check if it is allowed; if so, kick the card to spawn.
    // Returns whether this slot is now empty.
    TryEjectCard() {
        if (this.grabbedCard == null) {
            return true;
        }
        if (this.magnet) {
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
        for (const filter of this.filters) {
            if (!filter(card))
                return false;
        }
        return true;
    }
    
    // TODO PERF: Right now this runs on Update. Might be a performance issue.
    // TODO: When magneting, prioritize cards that are not in slots first. This allows players to "save" cards.
    TryMagnet() {
        if (!this._enabled)
            return false;
        // Magneting pulls the first valid card.
        // Returns if a card was grabbed.
        for (const card of BCard.cardRegistry) {
            // Checks for entering slots is mostly on the card itself, so we let the card handle whether it can.
            if (card.TryEnterSlot(this))
                return true;
        }
        return false;
    }
}
customElements.define("b-card-slot", BCardSlot);