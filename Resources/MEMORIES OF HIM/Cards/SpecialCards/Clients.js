// dog-faced thing

class FitchCard extends BCard {
    description = "The smell of soot and gunpowder. An underlying intensity. You fear it.";

    constructor(parent, position) {
        super("client", parent, position, []);
        this.AddImage("/Resources/MEMORIES OF HIM/Sprites/fitch.png");
        this.cardArt_e.style.backgroundColor = "rgb(54, 21, 13)";
    }
}
customElements.define("b-fitch-card", FitchCard);