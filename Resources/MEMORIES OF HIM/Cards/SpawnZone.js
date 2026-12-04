// TODO: At some point I should rewrite this to use BMOH and rely on html element positioning less
class SpawnZone extends BMOH {
    static instance = null;
    
    // Positions are relative to parent.
    get left() {
        return this.offsetLeft - this.offsetWidth / 2;  // Element is positioned with transform, offsetleft doesn't consider this
    }
    get right() {
        return this.left + this.offsetWidth;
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
    
    spawnColliders = [
        
    ];
    
    // Used to get the "next" spawn position
    incrementalPosition = 0;
    
    constructor() {
        super();
        SpawnZone.instance = this;
        // Since spawnPosition is the center of the card, this is used to get the top left corner.
        let card_half = BCard.size.Divide(2);
        for (let pos of this.spawnPositions) {
            let bounds = new Bounds(pos.Subtract(card_half), BCard.size);
            this.spawnColliders.push(new Collider(this, "CardSlot", bounds.left, bounds.top, bounds.right, bounds.bottom));
        }
    }
    
    GetSpace() {
        let try_count = this.spawnColliders.length;
        this.incrementalPosition = this.incrementalPosition % try_count;  // Ensures no overflow
        // Try positions starting from incremental
        for (let i = 0; i < try_count; i++) {
            if (!this.SpaceHasCard(this.incrementalPosition)) {
                return this.spawnPositions[this.incrementalPosition++];
            }
            this.incrementalPosition = (this.incrementalPosition + 1) % try_count;
        }
        // Place at incremental position
        return this.spawnPositions[this.incrementalPosition++];
    }
    
    SpaceHasCard(index) {
        let checked_col = this.spawnColliders[index];
        for (let col of checked_col.collidingWith) {
            if (checked_col.bounds.PointInBounds(col.middle))
                return true;
        }
        return false;
    }
}
customElements.define("b-spawn-zone", SpawnZone);
