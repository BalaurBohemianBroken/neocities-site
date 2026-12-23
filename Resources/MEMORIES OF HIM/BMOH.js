class BMOH extends HTMLElement {
    hiddenClaimants = new Set();
    _storedDisplay = "unset";
    collider = null;
    
    // Being disabled turns sets display to none, and stops this object's update loop from running.
    _enabled = true;
    // A parent should only ever be a bmoh object. This is not the DOM parent, but something to copy transforms from.
    // No parent should mean relative to document body.
    _parent = null;
    get parent() { return this._parent; }
    set parent(parent) {
        this._parent = parent;
        if (this._parent === null || !this.positionedAbsolute)
            return;
        this.x = this.x;
        this.y = this.y;
    }
    
    // Origin position. This is where it is before any translation or rotation
    get position() {
        return new Vector2(this.x, this.y);
    };
    set position(value) {
        this.x = value.x;
        this.y = value.y;
    };
    
    
    // Non-absolute mode use for elements that rely on the DOM to position, for example a card slot in a flexbox.
    // Non-absolute objects don't copy their parent's transform, their position is based on their DOM position.
    positionedAbsolute = true;
    _xLocal = 0;
    _yLocal = 0;
    get x() {
        if (this.positionedAbsolute) {
            let pp = 0;
            if (this.parent) {
                pp = this.parent.x;
            }
            return this._xLocal + pp;
        }
        return PagePosition(this).x;
    }
    set x(value) {
        if (!this.positionedAbsolute) {
            console.trace("Trying to set position on a non-absolute object.");
            return;
        }
        let pp = 0;
        if (this.parent) { pp = this.parent.x; }
        this._xLocal = value - pp;
        this.style.left = value + 'px';
    }
    get y() {
        if (this.positionedAbsolute) {
            let pp = 0;
            if (this.parent) {
                pp = this.parent.y;
            }
            return this._yLocal + pp;
        }
        return PagePosition(this).y;
    }
    set y(value) {
        if (!this.positionedAbsolute) {
            console.trace("Trying to set position on a non-absolute object.");
            return;
        }
        let pp = 0;
        if (this.parent) { pp = this.parent.y; }
        this._yLocal = value - pp;
        this.style.top = value + 'px';
    }
    
    // Where the content is positioned relative to the true x/y
    _offsetX = 0;
    _offsetY = 0;
    get offsetX() {
        return this._offsetX;
    }
    set offsetX(value) {
        this._offsetX = value;
        this.style.transform = `translate(${this.offsetX}px, ${this.offsetY}px)`;
    }
    get offsetY() {
        return this._offsetY;
    }
    set offsetY(value) {
        this._offsetY = value;
        this.style.transform = `translate(${this.offsetX}px, ${this.offsetY}px)`;
    }
    
    // I have manual width and height because hidden elements will report 0 otherwise.
    _width = 0;
    _height = 0;
    automaticSize = false;  // If true, always get size based on display element. Setting size with this isn't supported.
    get width() {
        if (this.automaticSize)
            return this.getBoundingClientRect().width;
        return this._width;
    }
    set width(value) {
        this._width = value;
        this.style.width = value + "px";
    }
    get height() {
        if (this.automaticSize)
            return this.getBoundingClientRect().height;
        return this._height;
    }
    set height(value) {
        this._height = value;
        this.style.height = value + "px";
    }
    get size() {
        return new Vector2(this.width, this.height);
    }
    
    get left() {
        return this.x + this.offsetX;
    }
    get right() {
        return this.x + this.offsetX + this.width;
    }
    get top() {
        return this.y + this.offsetY;
    }
    get bottom() {
        return this.y + this.offsetY + this.height;
    }
    get middle() {
        return new Vector2((this.right + this.left) / 2, (this.bottom + this.top) / 2);
    }
    
    get bounds() {
        return new Bounds(this.left, this.top, this.width, this.height);
    }
    
    AlignCenter() {
        this.offsetX = -this.width / 2;
        this.offsetY = -this.height / 2;
    }
    
    GenericCollider(layer) {
        this.collider = new Collider(this, layer, this.left, this.top, this.right, this.bottom)
        return this.collider;
    }
    
    SetEnabled(value) {
        this._enabled = value;

        if (this._enabled) {
            this.ReleaseClaimHidden(this);
        }
        else {
            this.ClaimHidden(this);
        }
    }
    
    ClaimHidden(claimant) {
        this.hiddenClaimants.add(claimant);
        this.UpdateHidden();
    }
    
    ReleaseClaimHidden(claimant) {
        this.hiddenClaimants.delete(claimant);
        this.UpdateHidden();
    }
    
    // Hidden is similar to disabled, except its update loop still runs, and it signifies its state can change more easily.
    UpdateHidden() {
        // Not the best way to do this but it works for my usecase.
        if (this.collider !== null) {
            this.collider.SetEnabled(this.hiddenClaimants.size === 0);
        }
        
        if (this.hiddenClaimants.size > 0) {
            if (this._storedDisplay === "unset" || this.style.display !== "none")
                this._storedDisplay = this.style.display;
            this.style.display = "none";
            return;
        }
        if (this._storedDisplay === "unset")
            return;
        this.style.display = this._storedDisplay;
        this._storedDisplay = "unset";
    }
    
    // Events you can add:
    // Update: called every frame if this object is enabled.
    // DebugUpdate: always called every frame
}