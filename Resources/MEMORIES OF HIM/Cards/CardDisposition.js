// TODO: Double click on card to flip it and reveal more info. This should not be explained to the player.
class CardDisposition extends BCard {
    disposition = [];

    constructor(card_name, parent, position, disposition = []) {
        super(card_name, parent, position);
        this.cardArt_e.style.cssText += "display: grid; grid-template: 30px 30px/30px 30px; gap: 5px; padding: 10px;";
        this.AddDispositions(disposition);
    }

    AddDispositions(disposition = []) {
        for (const d of disposition) {
            this.cardArt_e.appendChild(d);
            this.disposition.push(d);
        }
    }
}
customElements.define("b-card-disposition", CardDisposition);