class Fatigue extends BCard {
    static instance = null;
    static levels = [
        "painfully tired",
        "weary",
        "drowsy",
        "awake",
        "fresh",
        "ALERT",
    ];
    get levelName() { return Fatigue.levels[this.level]};

    static onFatigueChange = new Set();
    tickInstance = null;
    
    _level = 5;
    get level() { return this._level; }
    set level(level) {
        for (const event of Fatigue.onFatigueChange)
            event();
        this._level = Math.max(level, 0);
        this.levelRemainingEnergy = RandomInt(this.energyRange.x, this.energyRange.y);
        this.name = this.levelName;
    }
    levelRemainingEnergy = -1;
    energyRange = new Vector2(2, 4);
    
    drainPaused = false;
    
    constructor(position) {
        // Fatigue starts on ALERT because the game begins with a horror event.
        super(Fatigue.levels[5], position);
        Fatigue.instance = this;
        this.tickInstance = this.OnTick.bind(this);
        // TODO: Move card events to their own functions, to prevent them from changing while in a slot.
        MOH.tickEvents.add(this.tickInstance);

        this.levelRemainingEnergy = RandomInt(this.energyRange.x, this.energyRange.y);
        // TODO ART: fatigue card
        this.AddText("fatigue");
    }
    
    disconnectedCallback() {
        this.Destroy();
    }
    
    Destroy() {
        MOH.tickEvents.delete(this.tickInstance);
    }
    
    OnTick() {
        if (this.drainPaused) return;
        
        this.levelRemainingEnergy -= 1;
        if (this.levelRemainingEnergy > 0)
            return;
        this.GrowTired();
    }
    
    GrowTired() {
        this.level = this.level - 1;
    }
}
customElements.define("b-fatigue", Fatigue);