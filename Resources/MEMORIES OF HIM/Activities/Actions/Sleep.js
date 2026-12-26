class SleepBase extends Action {
    name = "sleep";
    priority = 3;
    
    constructor() {
        super(...arguments);
        this.SetName(this.name);
    }
    
    FallAsleep() {
        Fatigue.instance.drainPaused = true;
        Fatigue.instance.SetLevel(4);
        for (let activity of MOH.instance.actionActivityController.activityList) {
            activity.SetEnabled(false);
        }
        for (let activity of MOH.instance.thoughtActivityController.activityList) {
            activity.SetEnabled(false);
        }
        this.SetEnabled(true);
    }
    
    WakeUp() {
        Fatigue.instance.drainPaused = false;
        for (let activity of MOH.instance.actionActivityController.activityList) {
            activity.SetEnabled(true);
        }
        for (let activity of MOH.instance.thoughtActivityController.activityList) {
            activity.SetEnabled(true);
        }
    }
}

// When a dream is active, the barrier between action and thought should disappear, and become a unified element for the dream.
class Sleep extends SleepBase {
    // TODO: Transition text based on your current fatigue, showing you getting comfortable or being too alert to sleep.
    static content = [
        "You want to be back in bed. There's nothing to fear, there.",
        "The veil between dead and alive, past, present, future, dream and reality. As a kit, you felt like an adventurer, exploring the edges of what it meant to feel alive.",
        "Somewhere to hide away, reset, recover.",
        "You really should get a better bed. This discarded pile of fabrics doesn't calm your thoughts like others' beds have.\nBesides, you spend enough time here to justify it.",  // TODO: If you do get a better bed, remove this.
        "You're tired. Even when you can't sleep, you're tired. It's annoying, and it's comfortable.",
        "Others are used to seeing you yawning regularly. No matter the time or when you woke up, you want to lie down.",
    ];
    
    static currentContent = 0;
    static contentChangeRange = new Vector2(5, 15);
    static timeToNextContent = 0;  // Content will change after this many OnProgress calls.
    
    get fatigueSlot() {
        return this.cardSlots[0];
    }
    
    constructor() {
        super(...arguments);
        this.SetContent(Sleep.GetContent());
        let s1 = this.AddCardSlot();
        s1.AddName("fatigue");
        s1.filters.add((card) => {
            return card instanceof Fatigue && card.level <= 2;
        });
        
        // TODO: Open more slots depending on how tired you are.
        // this.SpawnCardSlot();
        // this.SpawnCardSlot();
        // this.SpawnCardSlot();
    }
    
    static GetContent() {
        if (--Sleep.timeToNextContent <= 0) {
            Sleep.currentContent = RandomInt(0, Sleep.content.length - 1);
            Sleep.timeToNextContent = RandomInt(Sleep.contentChangeRange.x, Sleep.contentChangeRange.y);
        }
        return Sleep.content[Sleep.currentContent];
    }
    
    // Code to run when time progresses on this activity.
    OnProgress() {
        super.OnProgress();
        let new_content = Sleep.GetContent();
        // Only update content when not looking. Keeps some mystery!
        if (!this.selected)
            this.SetContent(new_content);

        if (Fatigue.instance.level <= 0) {
            this.fatigueSlot.lock = true;
        }
        else if (Fatigue.instance.level <= 1) {
            this.fatigueSlot.magnet = true;
        }
        
        if (this.fatigueSlot.grabbedCard === null) {
            return;
        }
        
        // TODO: Add more sleep states.
        let transfer_to = null;
        if (Fatigue.instance.level <= 0)
            transfer_to = new SleepExhausted();
        else
            transfer_to = new SleepWithoutDream();
        this.TransferSlotsToStored(transfer_to);
        this.activityController.AddActivity(transfer_to);
        this.Destroy();
    }
}

class SleepWithoutDream extends SleepBase {
    content = "You're comfy, and happy. You won't remember your dreams, but they weren't bad.";
    duration = 2;
    
    constructor() {
        super(...arguments);
        this.SetContent(this.content);
        this.FallAsleep();
    }
    
    // Code to run when time progresses on this activity.
    OnProgress() {
        super.OnProgress();
        // TODO: Small positive disposition for sleeping.
        this.duration--;
        if (this.duration <= 0) {
            this.WakeUp();
            this.activityController.AddActivity(new Sleep());
            this.Destroy();
        }
    }
}

class SleepExhausted extends SleepBase {
    content = "You crumple into bed. You don't move until you wake up much later. Your neck is stiff, and feel a vague sense of dread from your dreams.";
    duration = 2;

    constructor() {
        super(...arguments);
        this.SetContent(this.content);
        let c = new CardDisposition("fleeting dream", new Vector2(0, 0), [new Dread()])
        this.StoreCard(c);
        this.FallAsleep();
    }

    // Code to run when time progresses on this activity.
    OnProgress() {
        super.OnProgress();
        this.duration--;
        if (this.duration <= 0) {
            this.WakeUp();
            this.activityController.AddActivity(new Sleep());
            this.Destroy();
        }
    }
}

// TODO: Something that changes your cards while you sleep. Perhaps, new, nonsensical cards appear. Useful cards disappear for a while, then return upon next wake.

class DreamInterrogation extends SleepBase {
    content = `"Repeat your sentence."
The intercom stirs intense dread, no matter its content. What did you do wrong? Is this part of the test?
Maybe you saw it wrong. Maybe you interpreted it wrong. No, no no no, what was it... You can't go back, this has to be it. You won't go back!
"Fuck sake, hurry up and repeat."`;
}

class DreamEscape extends SleepBase {
    content = `Nameless creatures you've known for decades (what is a decade?) egress past you into the crowds and deep snow. Pain is so widespread that you cannot identify the barrier between mental, emotional, or laceration.
"YOU'RE FREE, YOU'RE FREE! GO! YOU NEED TO GO!"
It's finally over. You shift to stand, but fail, fall. A lifetime of torture. It is all you could imagine. You should be happy - you cannot be happy - you can't comprehend this as real.
The snow slowly adopts the red hue coating your chest. Your training, your instinct kicks in, analysing pulse, ambient and body temperature, constructing the same plans of survival that brought you this far. You know exactly what you must do; this time, you do not. You should be dead.
Your body does not tense up as it is turned. Lifted. Carried. Away, somewhere far away, and warm.`;
}

class DreamAttemptedEscape {
    content = `You remember the song, the one they smuggled in, the one that made them disappear. The steady beat accentuated by the cymbals, you match your pace to it. A march, into a jog, then a run through the halls.
Alarms are blaring, lights turned red. A deafening crack, a blinding pain in your chest, you don't stop, you do not blink, unwilling to lose sight of your escape, your mind is emptied, singularly focused on performance.
You were declawed, but not defanged, you stole a pulse to keep yours and the guilt burns into your tongue, your running now a frantic sprint, slamming into walls and redirecting momentum, your heart pounds into the hundreds and feels like it might arrest under the adrenaline, and panic, and terror and fury as you tackle and shred another, they need you alive and you need to be free in any way possible, another shot rings out-`;
}

class FailedToSleep {
    // This should delay sleeping by a tick or two, forcing thoughts to progress for a while.
    content = `How much more could you do if you never slept? All the creatures you could meet. The projects. How many things do you have to do <i>right now?</i>
Maybe the other side of your body will be more comfortable. Maybe the other side of the bed. Maybe the floor. Maybe with your paws atop the chair.
You settle down, eventually, with your bed atop you.`;
}