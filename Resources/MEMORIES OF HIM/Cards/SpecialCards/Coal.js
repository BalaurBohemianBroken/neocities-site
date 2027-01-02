class Coal extends BCard {
    constructor(position) {
        super("coal", position);
        // TODO: Coal artwork
        // this.AddImage("/Resources/MEMORIES OF HIM/Sprites/fitch.png");
        // this.cardArt_e.style.backgroundColor = "rgb(54, 21, 13)";
    }
}
customElements.define("b-card-coal", Coal);