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
    locked = false;

    constructor(parent) {
        super();
        this.style.display = "inline-block";
        this.style.position = "relative";
        // parent.appendChild(this);
        this.parent = parent;
        this.positionedAbsolute = false;
        // this.position = position;
        this.width = BCardSlot.width;
        this.height = BCardSlot.height;
        // this.AlignCenter();
        this.GenericCollider("CardSlot");
        
        this.style.borderRadius = "10px";
        // this.style.position = "absolute";
        this.style.border = `${BCardSlot._border_thickness}px solid #261e57`;
        this.style.backgroundColor = "#1d0d36";
    }
    
    TryEjectCard() {
        if (this.grabbedCard == null) {
            return true;
        }
        if (this.locked) {
            return false;
        }
        let ejected = this.grabbedCard; 
        ejected.LeaveSlot();
        ejected.moveTarget = SpawnZone.instance.GetSpace();
        return true;
    }
}
customElements.define("b-card-slot", BCardSlot);