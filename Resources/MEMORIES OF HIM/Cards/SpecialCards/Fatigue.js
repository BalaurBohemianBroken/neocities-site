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

    tickInstance = null;
    
    level = 4;
    levelRemainingEnergy = -1;
    energyRange = new Vector2(2, 4);
    
    drainPaused = false;
    
    constructor(parent, position) {
        super(Fatigue.levels[4], parent, position);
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
        this.SetLevel(this.level - 1);
    }
    
    SetLevel(level) {
        this.level = Math.max(level, 0);
        this.levelRemainingEnergy = RandomInt(this.energyRange.x, this.energyRange.y);
        this.name = this.levelName;
    }
}
customElements.define("b-fatigue", Fatigue);