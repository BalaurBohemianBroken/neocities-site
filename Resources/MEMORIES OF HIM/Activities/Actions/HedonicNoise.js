class HedonicNoise extends Action {
    constructor() {
        super(...arguments);
        this.SetName("hedonic noise");

        this.SetupMainCardTemplate(
            new ActivityTransitionTemplateDefault(`You've been binging on pleasures.
You don't feel <i>bad</i> exactly, but you don't feel like yourself. It's hard to think about anything.
You want euphoria. Treats, nectar, climax.`,
                this.StateDefault.bind(this)),
            [
                new ActivityTransitionTemplate(
                    Coal,
                    `Coal is a proud slut, and has shown interest. Do you want that?`,
                    [new BCardSlot([CardDisposition], [Passion])],
                    this.StateCoal.bind(this)
                ),
                
                new ActivityTransitionTemplate(
                    Money,
                    `A little indulgence would help... A lot might cure.`,
                    [new BCardSlot([Money]), new BCardSlot([Money])],
                    this.StateMoney.bind(this)
                ),
            ]
        );
        
        // TODO: When using money for hedonic noise, a small amount will suppress it for a while. Using 3 will cure it.
    }
    
    StateDefault() {
    }
    
    StateCoal() {
        if (this.cardSlots[1].grabbedCard !== null)
            this.TransitionToActivity(new CoalPassion1());
    }
    
    StateMoney() {
        this.TransitionToActivity(new MoneySmall1());
    }
}

class MoneySmall1 extends Action {
    constructor() {
        super(...arguments);
        this.SetContent(`You leave on your hero's journey, off to acquire a little treat.`);
    }

    OnProgress() {
        this.TransitionToActivity(new MoneySmall2());
    }
}

class MoneySmall2 extends Action {
    constructor() {
        super(...arguments);
        this.SetContent(`It was, pleasant. Not as much as usual. You still need more.`);
        this.ProduceDispositionCard("a little treat", [Passion]);
    }

    OnProgress() {
        this.TransitionToActivity(new HedonicNoise());
    }
}

// TODO: MoneyLarge.

class CoalPassion1 extends Action {
    constructor() {
        super(...arguments);
        this.SetContent(`As is typical of his style, he greets you at his door without clothes. It's effortless to express your needs, which are reciprocated without delay.
He is an expert with dialogue, effortlessly establishing your bounds and prying your lust in each sentence.`);
    }
    
    OnProgress() {
        this.TransitionToActivity(new CoalPassion2());
    }
}

class CoalPassion2 extends Action {
    constructor() {
        super(...arguments);
        this.SetContent(`The house is decorated with sights and scents, short stories that conclude here, in his bed, on your back, cumming in tandem again, content, weak whines, a mess for tomorrow.
His bed is soft. His arms are warm. His marks are reassuring. No anxieties, no dreams, no thoughts, just the soft beat of your hearts. You're happy, drifting through this moment.`);
        // TODO: Enter sleep state.
        // TODO: Reward.
        // new CardDisposition("deeply satisfied", MOH.GetSpawnPosition, [Passion, Passion, Hope, Hope])
    }

    OnProgress() {
        this.TransitionToActivity(new CoalPassion3(), false);
    }
}

class CoalPassion3 extends Action {
    constructor() {
        super(...arguments);
        this.SetContent(`You return home, filled with, hope.`);
    }

    OnProgress() {
        this.Destroy();
    }
}