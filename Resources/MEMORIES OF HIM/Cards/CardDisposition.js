// TODO: Double click on card to flip it and reveal more info. This should not be explained to the player.
class CardDisposition extends BCard {
    disposition = [];

    constructor(card_name, position, disposition = []) {
        super(card_name, position);
        this.cardArt_e.style.cssText += "display: grid; grid-template: 30px 30px/30px 30px; gap: 5px; padding: 10px;";
        this.AddDispositions(disposition);
    }

    AddDispositions(disposition = []) {
        for (const d of disposition) {
            let di = new d();
            this.cardArt_e.appendChild(di);
            this.disposition.push(di);
        }
    }
    
    NextDisposition() {
        for (const d of this.disposition) {
            if (!d.exhausted) {
                return d;
            }
        }
        return null;
    }
    
    OnUseCard() {
        super.OnUseCard();
        
        let d = this.NextDisposition();
        d.exhausted = true;
        if (this.NextDisposition() === null)
            this.Destroy();
    }
}
customElements.define("b-card-disposition", CardDisposition);