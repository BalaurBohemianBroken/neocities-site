// TODO: Volume check/adjustment
// TODO: Track passages the player's read, grey them out. Maybe this conflicts with the design of overwhelming the player?
// TODO: Pause button, between Activity panels.
// TODO: Metronome/pendulum, upgrade/debug
// TODO: Skip to next ticktock button
// TODO: Accessibility option to give more time to read.
class MOH {
    static instance = null;
    static tickSpeed = 17;
    static sfxTick =  new Audio("/Resources/MEMORIES OF HIM/SFX/Tick.mp3");
    static sfxTock =  new Audio("/Resources/MEMORIES OF HIM/SFX/Tock.mp3");
    
    spawnZone_e = null;
    playArea_e = null;
    actionActivityController = null;
    thoughtActivityController = null;

    static mousePosition = null;
    static update = new Set();
    static tickEvents = new Set();
    static tockEvents = new Set();

    static paused = false;
    
    lastFrameTime = -1;
    frameTime = -1;
    static get deltaMs() {
        return MOH.instance.frameTime - MOH.instance.lastFrameTime; 
    };
    static get deltaS() {
        return MOH.deltaMs / 1000; 
    };
    static get realTime() {
        return Date.now();
    };
    
    clockTime = 7500;
    clockSpeedMultiplier = 1;
    
    clockTimeRemaining = this.clockTime;
    clockNextTrigger = MOH.EClockTriggers.tick;
    
    
    constructor() {
        MOH.instance = this;
        this.lastFrameTime = MOH.realTime;
        this.frameTime = this.lastFrameTime;
        this.mousePosition = new Vector2();
        document.addEventListener("mousemove", this.MouseMove);

        this.StartGame();
    }
    
    StartGame() {
        this.clockTimeRemaining = this.clockTime;
        // This wrapping is necessary because otherwise this. is set to Window in setInterval
        setInterval(function () {MOH.instance.Update()}, MOH.tickSpeed);

        document.addEventListener("keydown", this.KeyboardInput.bind(this));

        this.spawnZone_e = document.getElementById("spawnZone");
        this.playArea_e = document.getElementById("playArea");
        this.actionActivityController = document.getElementById("actions");
        this.thoughtActivityController = document.getElementById("thoughts");

        this.actionActivityController.alignment = "left";
        this.thoughtActivityController.alignment = "right";

        this.Testing();
    }
    
    MouseMove(event) {
        MOH.mousePosition = new Vector2(event.pageX, event.pageY); 
    }
    
    KeyboardInput(event) {
        if (MOH.paused)
            return;
        
        if (event.key === "C") {
            Collider.ToggleDebug();
        }
        if (event.key === "a") {
            console.debug(MOH.mousePosition);
        }
        if (event.key === "f") {
            this.clockTimeRemaining = 0;
        }
    }
    
    Update() {
        this.lastFrameTime = this.frameTime;
        this.frameTime = MOH.realTime;
        if (MOH.paused)
            return;
        
        this.clockTimeRemaining -= MOH.deltaMs * this.clockSpeedMultiplier;
        if (this.clockTimeRemaining <= 0) {
            this.ClockProgressed();
            this.clockTimeRemaining += this.clockTime;  // += is used to carry any overflow to the next frame. Keeps on time.
        }
        
        Collider.CheckCollisions();
        
        // Check for Update events
        for (const obj of MOH.update) {
            if (obj.Update !== undefined) {
                if (!obj._enabled)
                    continue;
                obj.Update();
            }
            if (obj.DebugUpdate !== undefined) {
                obj.DebugUpdate();
            }
        }
    }
    
    ClockProgressed() {
        switch (this.clockNextTrigger) {
            case MOH.EClockTriggers.tick:
                this.Tick();
                break;
            case MOH.EClockTriggers.tock:
                this.Tock();
                break;
        }
    }

    Tick() {
        // Thought updates
        console.debug("tick");
        MOH.sfxTick.play();
        this.clockNextTrigger = MOH.EClockTriggers.tock;
        
        // Perform dedicated events first
        for (let event of MOH.tickEvents) {
            event();
        }
        // Perform Activities.
        this.actionActivityController.OnProgress();
        this.actionActivityController.OnMagnet();
    }

    Tock() {
        // Action updates
        console.debug("tock");
        MOH.sfxTock.play();
        this.clockNextTrigger = MOH.EClockTriggers.tick;

        for (let event of MOH.tockEvents) {
            event();
        }
        this.thoughtActivityController.OnProgress();
        this.thoughtActivityController.OnMagnet();
    }
    
    Testing() {
        let d = new Passion();
        let d2 = new Insight();
        d.exhausted = true;
        d2.exhausted = true;
        
        new CardDisposition("DESPAIR", MOH.GetSpawnPosition(), [d, new Insight(), new Passion(), new Insight()]);
        new CardDisposition("HOPE", MOH.GetSpawnPosition(), [new Passion(), d2]);
        new Fatigue(MOH.GetSpawnPosition());
        new CardFitch(MOH.GetSpawnPosition());
        new CardSoulRender(MOH.GetSpawnPosition());
        new CardWish(MOH.GetSpawnPosition());
        new Money(MOH.GetSpawnPosition());

        this.actionActivityController.AddActivity(new Sleep());
        this.actionActivityController.AddActivity(new Work());
        this.thoughtActivityController.AddActivity(new Work());
        let a = new BActivity();
        a.SetName("owo");
        a.SetContent(":3c");
        this.thoughtActivityController.AddActivity(a);
        this.thoughtActivityController.AddActivity(new MEMORIESOFHIM());
        this.thoughtActivityController.AddActivity(new HedonicNoise());
        // this.thoughtActivityController.AddActivity(new Sleep(false));

        this.actionActivityController.SelectFirstAvailable();
        this.thoughtActivityController.SelectFirstAvailable();
    }
    
    static GetSpawnPosition() {
        return this.instance.spawnZone_e.GetSpace();
    }

    static Pause() {
        MOH.paused = true;
        document.getElementById("play_layer").style.display = "none";
        document.getElementById("pause_layer").style.display = "";
    }

    static Unpause() {
        MOH.paused = false;
        document.getElementById("play_layer").style.display = "";
        document.getElementById("pause_layer").style.display = "none";
    }

    static SetCustomSpeedEnabled(state) {
        if (state) {
            document.getElementById("timescale_container").style.display = "";
        }
        else {
            document.getElementById("timescale_container").style.display = "none";
            let ts = document.getElementById("timescale")
            ts.value = 15;
            MOH.UpdateCustomSpeed(ts);
            MOH.instance.clockSpeedMultiplier = 1;
        }
    }
    
    static UpdateCustomSpeed(slider) {
        let label = document.getElementById("timescale_label");
        if (slider.value === "46") {
            label.innerText = "manual";
            MOH.instance.clockSpeedMultiplier = 0;
            return;
        }
        
        let destination_time = slider.value * 0.5 * 1000;
        MOH.instance.clockSpeedMultiplier = MOH.instance.clockTime / destination_time;
        label.innerText = destination_time / 1000 + " seconds";
    }

    static EClockTriggers = {
        tick: 1,
        tock: 2,
    };
}

// TODO: I should probably move this to a moh helper script
// just easy to put it here for now to ensure it gets loaded
function StringToElement(html) {
    const template = document.createElement('template');
    template.innerHTML = html.trim();
    const nNodes = template.content.childNodes.length;
    if (nNodes !== 1) {
        throw new Error("string does not represent a single element.");
    }
    return template.content.firstChild;
}

function GetSVGData(svgUrl, callback) {
    // this shit is stupid, shouldn't be this hard
    const my_request = new Request(svgUrl);
    fetch(my_request)
        .then((response) => response.text())
        .then((data) => {
            let parser = new DOMParser();
            let svg_doc = parser.parseFromString(data, "image/svg+xml");
            let path_element = svg_doc.querySelector("path");
            let path_data = path_element.getAttribute("d");
            callback(path_data);

        })
        .catch(console.error);
}

function PagePosition(element) {
    let rect = element.getBoundingClientRect();
    return new Vector2(rect.left + window.scrollX, rect.top + window.scrollY);
}

function AddCSS(text) {
    let style_sheet = document.createElement("style");
    style_sheet.textContent = text;
    document.head.appendChild(style_sheet);
}

Array.prototype.random = function () {
    return this[Math.floor((Math.random()*this.length))];
}

async function LoadScripts() {
    // request all the other scripts this game needs to run
    scripts_required = [
        // Broken up into sets based on dependencies. Sets are loaded in blocks.
        // Dependencies are primarily because of extends. Occasionally because of static variable access.
        [
            "/Resources/MEMORIES OF HIM/Vector2.js",
            "/Resources/MEMORIES OF HIM/Bounds.js",
            "/Resources/MEMORIES OF HIM/random.js",
            "/Resources/MEMORIES OF HIM/hover_tooltip.js",

            "/Resources/MEMORIES OF HIM/BMOH.js",
            "/Resources/MEMORIES OF HIM/moh-img.js",
        ],
        [
            "/Resources/MEMORIES OF HIM/Area.js",
            "/Resources/MEMORIES OF HIM/Collider.js",
            "/Resources/MEMORIES OF HIM/RenderController.js",
            "/Resources/MEMORIES OF HIM/Activities/ActivityController.js",
            
            "/Resources/MEMORIES OF HIM/Activities/BActivity.js",
            "/Resources/MEMORIES OF HIM/Cards/BDisposition.js",
            "/Resources/MEMORIES OF HIM/Cards/BCard.js",
            "/Resources/MEMORIES OF HIM/Cards/BCardSlot.js",
        ],
        [
            "/Resources/MEMORIES OF HIM/Activities/Thoughts/Think.js",
            
            "/Resources/MEMORIES OF HIM/Activities/Thoughts/MEMORIES.js",
            "/Resources/MEMORIES OF HIM/Activities/Thoughts/Crash.js",
            "/Resources/MEMORIES OF HIM/Activities/Thoughts/Down.js",
            "/Resources/MEMORIES OF HIM/Activities/Thoughts/MANIA.js",
            "/Resources/MEMORIES OF HIM/Activities/Thoughts/HedonicNoise.js",

            "/Resources/MEMORIES OF HIM/Activities/Thoughts/Impulse.js",
            "/Resources/MEMORIES OF HIM/Activities/Thoughts/Longing.js",
            
            "/Resources/MEMORIES OF HIM/Cards/CardDisposition.js",
            "/Resources/MEMORIES OF HIM/Cards/SpawnZone.js",
            "/Resources/MEMORIES OF HIM/Activities/Actions/Action.js",
            "/Resources/MEMORIES OF HIM/Cards/SpecialCards/Fatigue.js",
            "/Resources/MEMORIES OF HIM/Cards/SpecialCards/Clients.js",
            "/Resources/MEMORIES OF HIM/Cards/SpecialCards/Wish.js",
            "/Resources/MEMORIES OF HIM/Cards/SpecialCards/Money.js",
        ],
        [
            "/Resources/MEMORIES OF HIM/bg-stars.js",
            
            "/Resources/MEMORIES OF HIM/Activities/Actions/Sleep.js",
            "/Resources/MEMORIES OF HIM/Activities/Actions/Work.js",
            "/Resources/MEMORIES OF HIM/Activities/Actions/Explore.js",
        ],
    ]
    
    for (const script_batch of scripts_required) {
        await Promise.all(script_batch.map(url => LoadScript(url)))
    }
}

function LoadScript(url)  {
    return new Promise(resolve => {
        let script = document.createElement('script');
        script.src = url;
        script.type = 'text/javascript';
        script.onload = resolve;
        document.head.appendChild(script);
    })
}

async function Start() {
    await LoadScripts();
    new MOH();
}

Start();

// document.addEventListener('DOMContentLoaded', function() {new MOH()});