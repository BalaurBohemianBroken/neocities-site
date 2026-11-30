class SpawnZone extends BMOH {
    static instance = null;
    
    // Positions are relative to parent.
    get left() {
        return this.offsetLeft - this.offsetWidth / 2;  // Element is positioned with transform, offsetleft doesn't consider this
    }
    get right() {
        return this.left + this.offsetWidth;
    }
    get xMiddle() {
        return this.left + (this.right - this.left) / 2;
    }

    get top() {
        return this.offsetTop;
    }
    get bottom() {
        return this.offsetTop + this.offsetHeight;
    }
    get yMiddle() {
        return this.top + (this.bottom - this.top) / 2;
    }

    static spawnPadding = 10;
    get spawnLeft() {
        return this.left + BCard.width/2 + SpawnZone.spawnPadding;
    }
    get spawnRight() {
        return this.right - BCard.width/2 - SpawnZone.spawnPadding;
    }
    get spawnWidth() {
        return this.spawnRight - this.spawnLeft;
    }

    spawnPositions = [
        new Vector2(this.spawnLeft + (this.spawnWidth * (0)), this.yMiddle),
        new Vector2(this.spawnLeft + (this.spawnWidth * (1/5)), this.yMiddle),
        new Vector2(this.spawnLeft + (this.spawnWidth * (2/5)), this.yMiddle),
        new Vector2(this.spawnLeft + (this.spawnWidth * (3/5)), this.yMiddle),
        new Vector2(this.spawnLeft + (this.spawnWidth * (4/5)), this.yMiddle),
        new Vector2(this.spawnLeft + (this.spawnWidth * (5/5)), this.yMiddle),
    ];    
    
    // Used to get the "next" spawn position
    incrementalPosition = 0;
    
    GetSpace() {
        // Try incremental position
        
        // Try remaining positions
        
        // Place at incremental position
    }
}
customElements.define("b-spawn-zone", SpawnZone);
