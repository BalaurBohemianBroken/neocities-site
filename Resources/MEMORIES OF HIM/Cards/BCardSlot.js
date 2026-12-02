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
    grabbedCard = null;

    constructor(parent, position) {
        super();
        parent.appendChild(this);
        this.position = position;
        this.width = BCardSlot.width;
        this.height = BCardSlot.height;
        this.AlignCenter();
        this.GenericCollider("CardSlot");
    }

    connectedCallback() {
        this.style.borderRadius = "10px";
        this.style.position = "absolute";
        this.style.border = `${BCardSlot._border_thickness}px solid #261e57`;
        this.style.backgroundColor = "#1d0d36";
        this.style.position = "absolute";
    }
    
    EjectCard() {
        
    }
}
customElements.define("b-card-slot", BCardSlot);