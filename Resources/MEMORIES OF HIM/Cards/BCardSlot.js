class BCardSlot extends BMOH {
    static _prefab = Helpers.ElementFromString(`
    <b-card-slot>
        
    </b-card-slot>`);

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

    static Instantiate(parent, position) {
        let card_slot = BCardSlot._prefab.cloneNode(true);
        parent.appendChild(card_slot);
        card_slot.position = position;
        card_slot.collider = new Collider(card_slot, BCardSlot.width, BCardSlot.height, "CardSlot");
        card_slot.collider.onCollide.add(card_slot.OnCollide.bind(card_slot))
        return card_slot;
    }

    constructor() {
        super();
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
    
    OnCollide(other) {

    }
}
customElements.define("b-card-slot", BCardSlot);