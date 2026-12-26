class WorkBase extends Action {
    static manualWorkCount = 0;
    name = "work";
    priority = 2;
    
    constructor() {
        super(...arguments);
        this.SetName(this.name);
    }
}

class Work extends WorkBase {
    static _workTriggeredCount = 0;
    static _workDescriptions = [

    ];
    
    defaultText = "Exchange life and skill for promises.";
    
    workManualStart = `Several glasses deep, over the bustle of the bustle of the post-shift Stoat & Magpie, your lutrine company rambled.
"The pay is insulting, everyone looks at you funny <i>and</i> looks funny, and I'm gonna take the first chance I get to move East."
"But they're a good lot."`;
    
    constructor() {
        super(...arguments);
        let s1 = this.AddCardSlot();
        s1.onGrabbedCard.add(this.OnGrabbedCard.bind(this));
        s1.filters.add((card) => {return card instanceof Fatigue || card instanceof Client});

        this.SetContent(this.defaultText);
    }

    OnGrabbedCard(slot, card) {
        if (card === null) {
            this.SetContent(this.defaultText);
            return;
        }
        if (card instanceof Fatigue) {
            this.SetContent(this.workManualStart);
            return;
        }
        if (card instanceof Client) {
            // TODO: Client stuff.
        }
    }
    
    OnProgress() {
        super.OnProgress();
        let s1 = this.cardSlots[0];
        if (s1.grabbedCard === null)
            return;
        if (s1.grabbedCard instanceof Fatigue) {
            let w = new WorkManualStart();
            this.TransferSlotsToStored(w);
            this.activityController.AddActivity(w);
            this.activityController.SelectActivity(w);
            this.Destroy();
        }
    }
}

class WorkManualStart extends WorkBase {
    // TODO: Spawn one money. Work manual text.
    constructor() {
        super(...arguments);
        this.SetName("work");
    }
    
    OnProgress() {
        super.OnProgress();
        this.activityController.AddActivity(new Work());
        this.Destroy();
    }
}

class WorkTransition1 extends Work {
    content = `The rules grow regularly. No: Others. Deaths (not anymore). <s>Past events</s> (too hypocritical). Politics. <s>Lesser beings</s> Non-sapients (shit, sorry). You may need to leave abruptly. Do not return for at least 4 full machinas.
The rules temper the torrent, maintain the mystique. Currency, compels their relaxation.
The rules dissolve in the face of loneliness.`;
}

class WorkFitch extends Work {
    static fitchColor = "#DBF";
    
    content = `You open your door. There is nobody in sight.
    "<span style="color: ${WorkFitch.fitchColor}">Greetings.</span>"
    At the lower limits of your sight, a little white creature rears onto its hind legs. Pink eyes peer upwards atop a pointed snout.`;
}

class WorkFitchStart extends Work {
    content = `The lesser- the, uplifted creature hops onto the client's chair and places its forepaws upon the table, standing on its hind legs. It calls itself Fitch.
    It's... cute. Nonetheless, you need payment.
    
    Fitch places its left paw firmly atop the right and in a swift motion, degloves it. The prosthetic beneath is advanced, its fur sheath lays deflated upon the table.
    Fitch opens a panel in the metal, and dispenses too much money upon the table. You take what is necessary, as it efficiently grabs and reclaims tokens with its teeth.`;
    
    content2 = `It presents its glove for channelling.`
}

class WorkMagmaDragon extends Work {
    
}