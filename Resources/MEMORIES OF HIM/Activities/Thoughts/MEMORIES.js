class MEMORIESOFHIM extends BActivity {
    memoriesRemaining = 0;
    memoriesRange = new Vector2(5, 10);
    static weakMemoriesThreshold = 3;
    
    // Memories start strong, but get less severe as they run out.
    
    constructor() {
        super(...arguments);
        this.SetName("MEMORIES");  // TODO: How can I fit the name memories of him in the side bar?
        this.SetContent("It feels like a rope around your throat. Your control is slipping.\nYou don't have long left.");
        // TODO: implement memories of him.
    }
    
    OnProgress() {
        
    }
    
    SpawnMemory() {
        if (this.memoriesRemaining <= MEMORIESOFHIM.weakMemoriesThreshold)
            null;
        
        this.memoriesRemaining--;
    }
    
    MemoryFuck() {
        // this.SetContent(`The dent of his claws.
        //     The heat of his passion.
        //     Lost breath. Laughter.
        //     Irrevocably marked.`
        // );
        new CardDisposition("love lost", MOH.GetSpawnPosition(), [new Passion(), new Passion(), new Passion()]);
    }
}