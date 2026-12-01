// Requires Vector2
class Bounds {
    position;
    size;
    
    get left() {
        return this.position.x;
    }
    get top() {
        return this.position.y;
    }
    get w() {
        return this.size.x;
    }
    get h() {
        return this.size.y;
    }
    get right() {
        return this.position.x + this.size.x;
    }
    get bottom() {
        return this.position.y + this.size.y;
    }
    
    constructor(x, y, w, h) {
        // provided 2 vector2s
        if (x instanceof Vector2 && y instanceof Vector2) {
            this.position = x;
            this.size = y;
        }
        // provided 4 ints
        else {
            this.position = new Vector2(x, y);
            this.size = new Vector2(w, h);
        }
    }
    
    PointInBounds(position) {
        return (position.left < this.right && position.left > this.left
        && position.top < this.bottom && position.top > this.top);
    }
    
    BoundsInBounds(bounds) {
        return (
            this.left < bounds.right &&
            this.right > bounds.left &&
            this.top < bounds.bottom &&
            this.bottom > bounds.top
        );
    }
}