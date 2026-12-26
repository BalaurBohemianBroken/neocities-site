class Client extends BCard {
    
}

class CardSoulRender extends Client {
    // Soul render provides you double payment, but provides the protagonist with a horrific memory of someone's death.
    // Soul render feels a kinship with the protagonist, as the protagonist lives through others' most emotional experiences, and soul render creates them.
    // Soul Render is an open secret in the underworld. People have stories, but no one has much information on them, other than that they are vaguely malicious.
    // The protagonist is the one with the most knowledge of Soul Render. Their knowledge may be used to harm Soul Render.
    description = "How next might she contort a spirit? She delights in cutting-edge shapes.";
    
    constructor(position) {
        super("soul render", position);
        this.AddImage("/Resources/MEMORIES OF HIM/Sprites/SoulRender.svg");
        this.cardArt_e.style.background = "linear-gradient(166deg,rgba(0, 0, 0, 1) 0%, rgba(0, 32, 0, 1) 61%, rgba(0, 36, 1, 1) 100%)";

        let l = `A sense of impending doom, prickling cold and racing heart. She is anxiety, she is desire, and is often a prompt and grizzly demise.
        But in you, she feels kinship. Are your her friend? Pet? Toy? Maybe, everyone thinks they are, maybe that's how she works, to make you think that you're different, you're safe.`
        l = `She holds your paw, and the tissue is wet because it's not hers. Copper fills your lungs. You suppress a tremor that threatens to shatter you. You hold a paw to your heart, focus on the thumps, focus on being alive as you see what it was like to be taken.
        "You, understand?"
        There is no answer but an emphatic yes. What you think, what you feel does not matter. Play to the beast's desire, or it will be enforced.
        But maybe, you <i>do</i> understand. There is a twinge of longing to stay with her, to truly connect, remain special for a moment longer. You let her in. She knows this.`
    }
}
customElements.define("b-card-soul-render", CardSoulRender);

class CardFitch extends Client {
    description = "The smell of soot and gunpowder. An underlying intensity. You fear it.";

    constructor(position) {
        super("client", position);
        this.AddImage("/Resources/MEMORIES OF HIM/Sprites/fitch.png");
        this.cardArt_e.style.backgroundColor = "rgb(54, 21, 13)";
    }
}
customElements.define("b-card-fitch", CardFitch);