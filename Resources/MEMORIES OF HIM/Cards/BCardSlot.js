// TODO: The rounded corners don't match the cards.
// TODO: Hitbox is a few pixels too large.
class BCardSlot extends BMOH {
    static _border_thickness = 2;

    static get width() {
        return BCard.width + BCardSlot._border_thickness * 2;
    }
    static get height() {
        return BCard.height + BCardSlot._border_thickness * 2;
    }
    
    collider = null;
    grabbedCard = null;  // Set by the card.
    locked = false;
    
    slotName = null;
    nameElement = null;
    
    filters = [];

    constructor() {
        super();
        this.style.display = "inline-block";
        this.style.position = "relative";
        this.style.alignContent = "center";
        // parent.appendChild(this);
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
        if (this.locked) {
            this.TryMagnetCard()
        }
    }
    
    Destroy() {
        try {
            MOH.update.delete(this);
            this.collider.Destroy();
            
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
        if (this.locked) {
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
}
customElements.define("b-card-slot", BCardSlot);