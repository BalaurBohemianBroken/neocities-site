class Money extends BCard {
    static instances = new Set();
    static moneyUrl = "/Resources/MEMORIES OF HIM/Sprites/money.svg";
    
    constructor(position) {
        super("money", position);
        this.AddImage(Money.moneyUrl);
        Money.instances.add(this);
    }
    
    Destroy() {
        super.Destroy();
        Money.instances.delete(this);
    }
}
customElements.define("b-money", Money);