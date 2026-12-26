class SleepBase extends Action {
    name = "sleep";
    priority = 3;
    
    constructor() {
        super(...arguments);
        this.SetName(this.name);
    }
    
    FallAsleep() {
        Fatigue.instance.drainPaused = true;
        Fatigue.instance.level = 4;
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

// TODO: Maybe multiple bed upgrades? One increase disposition burning, the other increases how long you can be awake.
// TODO: Upgrade that prevents weary from magneting fatigue. Pestis medication, JALT reference?
// When a dream is active, the barrier between action and thought should disappear, and become a unified element for the dream.
class Sleep extends SleepBase {
    static content = [
        "You want to be back in bed. There's nothing to fear, there.",
        "The veil between dead and alive, past, present, future, dream and reality. As a kit, you felt like an adventurer, exploring the edges of what it meant to feel alive.",
        "Somewhere to hide away, reset, recover.",
        "You really should get a better bed. This discarded pile of fabrics doesn't calm your thoughts like others' beds have.\nBesides, you spend enough time here to justify it.",  // TODO: If you do get a better bed, remove this.
        "You're tired. Even when you can't sleep, you're tired. It's annoying, and it's comfortable.",
        "Others are used to seeing you yawning regularly. No matter the time or when you woke up, you want to lie down.",
    ];
    
    static transitionContent = [
        [
            "Every blink is a struggle not to pass out on the spot.",
            "Fatigue has disconnected your mind from your body. You move automatically towards rest.",
            "The burden of narcolepsy claims you once more.",
            "You pushed yourself too far again. You need to be more careful. Rest for now.",
        ],
        [
            "You want to curl up and stop thinking for a while.",
            "Sometimes you wish you had the energy other creatures do. But this is who you are.",
            "Sleep sounds good about now.",
            "You miss your bed.",
        ],
        [
            "You still have some energy left, but there's no telling how much longer for. Better to be safe.",
            "Your guardian wouldn't be happy with you resting so soon. You're glad you're an adult now.",
            "The wave hasn't come on yet, but maybe you don't need to keep pushing yourself.",
            "You're twirling your foot on the floor, weighing up if you can justify resting yet.",
        ],
        [
            "Actually, you don't feel like you need to, right now.",
            "For now, you feel pretty awake. You wanna do something with this.",
            "You know if you lie down now, you'll just get anxious.",
            "As cozy as it would be, you should do more with your day.",
        ],
        [
            "Nope nope nope, you gotta go out and do things.",
            "You've not felt this awake for, ever, maybe!",
            "The only thing you can think of doing with your bed right now is jumping on it. You gotta get this energy out.",
            "You're so awake, is this how everyone else feels? Sleep seems unthinkable right now."
        ]
    ];
    get currentTransitionBlock() {
        let card = Fatigue.instance;
        let l = card.level;
        if (l > 3)  // L4 shares text with L3. L5+ use last entry.
            l = Math.min(l - 1, Sleep.transitionContent.length);
        return Sleep.transitionContent[l];
    }
    transitionIndex = 0;
    
    static currentContent = 0;
    static contentChangeRange = new Vector2(5, 15);
    static timeToNextContent = 0;  // Content will change after this many OnProgress calls.
    sleepThreshold = 2;
    
    get fatigueSlot() {
        return this.cardSlots[0];
    }
    static get defaultContent() {
        return Sleep.content[Sleep.currentContent];
    }

    fatigueChangeEvent = null;  // Need a reference so it can be removed in Destroy
    
    constructor() {
        super(...arguments);
        this.SetContent(Sleep.ProgressSleepText());
        let s1 = this.AddCardSlot();
        s1.AddName("fatigue");
        s1.filters.add((card) => {
            return card instanceof Fatigue;
        });
        
        s1.onGrabbedCard.add(this.OnFatigueGrabbed.bind(this));
        this.fatigueChangedEvent = this.OnFatigueChange.bind(this);
        Fatigue.onFatigueChange.add(this.fatigueChangedEvent);
        
        // TODO: Open more slots depending on how tired you are.
        // this.SpawnCardSlot();
        // this.SpawnCardSlot();
        // this.SpawnCardSlot();
    }
    
    Destroy() {
        try {
            super.Destroy();
            Fatigue.onFatigueChange.delete(this.fatigueChangedEvent);
        }
        catch (e) {
            console.warn(e);
        }
    }
    
    OnFatigueGrabbed(slot, card) {
        if (card === null) {
            this.SetContent(Sleep.defaultContent);
            return;
        }
        this.SetContent(this.currentTransitionBlock[this.transitionIndex]);
    }
    
    OnFatigueChange() {
        // Choose a what our transition text is for this level.
        this.transitionIndex = Math.floor(Math.random() * this.currentTransitionBlock.length);
        if (this.fatigueSlot.grabbedCard === null)
            return;
        
        this.SetContent(this.currentTransitionBlock[this.transitionIndex]);
    }
    
    static ProgressSleepText() {
        if (--Sleep.timeToNextContent <= 0) {
            Sleep.currentContent = RandomInt(0, Sleep.content.length - 1);
            Sleep.timeToNextContent = RandomInt(Sleep.contentChangeRange.x, Sleep.contentChangeRange.y);
        }
        return Sleep.defaultContent;
    }
    
    // Code to run when time progresses on this activity.
    OnProgress() {
        super.OnProgress();
        let new_content = Sleep.ProgressSleepText();
        // Only update content when not looking. Keeps some mystery!
        if (!this.selected)
            this.SetContent(new_content);

        if (Fatigue.instance.level <= 0) {
            this.fatigueSlot.lock = true;
        }
        else if (Fatigue.instance.level <= 1) {
            this.fatigueSlot.magnet = true;
        }
        
        if (this.fatigueSlot.grabbedCard === null || Fatigue.instance.level > this.sleepThreshold) {
            return;
        }

        Sleep.timeToNextContent = 0;  // When we progress, choose new text.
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