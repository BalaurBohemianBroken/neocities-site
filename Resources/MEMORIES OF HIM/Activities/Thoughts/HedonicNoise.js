class HedonicNoise extends BActivity {
    constructor() {
        super(...arguments);
        this.SetName("hedonic noise");
        this.SetContent(`You've been binging on pleasures.
You don't feel <i>bad</i> exactly, but you don't feel like yourself. It's hard to think about anything.
You want euphoria. Treats, nectar, climax.`);
        // TODO: Hedonic noise. Option for use with patrons, money. Will try to consume things, but can be stopped.
        //   If choosing a character, must be combined with passion to work
    }
}