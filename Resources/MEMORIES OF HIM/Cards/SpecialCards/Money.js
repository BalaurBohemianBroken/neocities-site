// TODO: Add more variants of shape, colour and rotation of money gem.
class Money extends BCard {
    static instances = new Set();
    
    constructor(position) {
        super("fragment", position);
        this.AddImage("/Resources/MEMORIES OF HIM/Sprites/money.svg");
        Money.instances.add(this);
    }
    
    Destroy() {
        super.Destroy();
        Money.instances.delete(this);
    }
}
customElements.define("b-money", Money);