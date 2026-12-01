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

    get position() {
        return new Vector2(this.x, this.y);
    }
    set position(to) {
        this.x = to.x;
        this.y = to.y;
    }
    get x() {
        return Number(this.style.left.slice(0, -2));
    }
    set x(value) {
        this.style.left = value + "px";
    }
    get y() {
        return Number(this.style.top.slice(0, -2));
    }
    set y(value) {
        this.style.top = value + "px";
    }
    
    collider = null;
    grabbedCard = null;

    constructor(parent, position) {
        super();
        parent.appendChild(this);
        this.position = position;
        this.collider = new Collider(this, BCardSlot.width, BCardSlot.height, "CardSlot");
        // this.collider.onCollide.add(this.OnCollide.bind(this))
        return this;
    }

    connectedCallback() {
        this.style.borderRadius = "10px";
        this.style.transform = "translate(-50%, -50%)";
        this.style.position = "absolute";
        this.style.width = BCard.width + BCardSlot._border_thickness * 2 + "px";
        this.style.height = BCard.height + BCardSlot._border_thickness * 2 + "px";
        this.style.border = `${BCardSlot._border_thickness}px solid #261e57`;
        this.style.backgroundColor = "#1d0d36";
        this.style.position = "absolute";
    }
    
    EjectCard() {
        
    }
}
customElements.define("b-card-slot", BCardSlot);