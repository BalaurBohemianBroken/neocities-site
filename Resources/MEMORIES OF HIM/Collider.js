// Could split some of this off into a CollisionLayer class.
class Collider extends BMOH {
    static eLayerName = {
        "Card": 0,
        "CardSlot": 1,
        "Ghost": 2,
        "All": 3,
    }
    
    static allColliders = new Set();
    static collisionLayers = [
        new Set(),
        new Set(),
        new Set(),
        new Set(),
    ]
    
    static collisionMatrix = [
    //      C  
    //      a  
    //      r  
    //      d  
    //   C  s  G
    //   a  l  h
    //   r  o  o  a
    //   d  t  s  l
    //   s  s  t  l
        [0, 1, 0, 1],  // Cards
        [1, 0, 0, 1],  // Card slots
        [0, 0, 0, 0],  // Ghost
        [1, 1, 0, 1],  // All
    ]
    
    static debugCollider = false;
    static debugColorShiftAmount = 30;
    static debugColorShiftCount = 0;
    static debugContainer = null;
    static debugFunction = null;
    debugHue = 0;
    
    layer = "";
    layer_i = -1;

    onCollide = new Set();
    
    // TODO: For some reason, colliders collide with themselves.
    collidingWith = new Set();

    constructor(parent, layer, left, top, right, bottom) {
        super();
        this.layer = layer;
        this.layer_i = Collider.eLayerName[layer];
        
        Collider.allColliders.add(this);
        if (!(layer in Collider.eLayerName)) {
            console.trace("Layer " + layer + " does not exist.");
            return;
        }
        Collider.collisionLayers[this.layer_i].add(this);
        
        this.style.display = "none";
        this.parent = parent;
        this.x = left;
        this.y = top;
        this.width = right - left;
        this.height = bottom - top;
        
        this.debugHue = (Collider.debugColorShiftAmount * Collider.debugColorShiftCount++) % 360;  // Keeps hue consistent as collider list changes.
        this.parent.appendChild(this);
    }
    
    disconnectedCallback() {
        this.Destroy();
    }
    
    _OnCollide(collided_with) {
        this.collidingWith.add(collided_with);
        for (const event of this.onCollide) {
            event(collided_with);
        }
    }
    
    Destroy() {
        Collider.allColliders.delete(this);
        Collider.collisionLayers[this.layer_i].delete(this);
        this.remove();
    }
    
    IsColliding(other) {
        // other is either a Collider, or a Bounds.
        let bounds = other;
        if (other instanceof Collider) {
            bounds = other.bounds;
        }
        return this.bounds.BoundsInBounds(bounds);
    }

    static CheckCollisions() {
        // Clear last frame's collision info.
        for (let col of Collider.allColliders) {
            col.collidingWith = new Set();
        }
        
        for (let i = 0; i < Collider.collisionLayers.length; i++)  {
            for (let j = i; j < Collider.collisionLayers.length; j++) {
                if (!Collider.CanLayersCollide(i, j)) continue;
                Collider.CheckCollisionsBetweenLayers(i, j);
            }
        }
    }

    static CheckCollisionsBetweenLayers(l1, l2) {
        // TODO: This will need a special rule if we're checking collider against itself, to prevent multiple collisions firing.
        let l1_colliders = Collider.collisionLayers[l1];
        let l2_colliders = Collider.collisionLayers[l2];
        for (let collider of l1_colliders) {
            if (!collider) continue;  // Can happen if a collision causes a destruction.
            for (let other of l2_colliders) {
                if (!other) continue;
                if (collider.IsColliding(other)) {
                    // TODO: I can implement one-way collisions with my current set up, if I want to.
                    collider._OnCollide(other);
                    other._OnCollide(collider);
                }
            }
        }
    }

    static CanLayersCollide(matrix1, matrix2) {
        return Collider.collisionMatrix[matrix1][matrix2] !== 0;
    }

    static DebugUpdate() {
        let dc = Collider.debugContainer;
        // Could maybe reuse elements rather than recreate from scratch? Not sure if worth for debug.
        dc.innerHTML = "";
        
        for (let collider of Collider.allColliders) {
            let col = document.createElement("div");
            col.style.position = "absolute";
            let b = collider.bounds;
            col.style.left = b.left + "px";
            col.style.top = b.top + "px";
            col.style.width = b.w + "px";
            col.style.height = b.h + "px";
            col.style.backgroundColor = `hsl(${collider.debugHue}, 100%, 50%, 0.4)`;
            dc.appendChild(col);
        }
    }
    
    static ToggleDebug() {
        Collider.debugCollider = !Collider.debugCollider;
        if (Collider.debugCollider) {
            let dc = document.createElement("div");
            dc.style.position = "absolute";
            dc.style.left = "0";
            dc.style.top = "0";
            dc.style.zIndex = "99999";
            dc.style.pointerEvents = "none";
            Collider.debugContainer = dc;
            document.body.appendChild(dc);
            
            Collider.debugFunction = Collider.DebugUpdate;
            MOH.updateEvents.add(Collider.debugFunction);
        }
        else if (!Collider.debugCollider) {
            Collider.debugContainer.remove();
            Collider.debugContainer = null;
            
            MOH.updateEvents.delete(Collider.debugFunction);
            Collider.debugFunction = null;
        }
    }
}
customElements.define("b-collider", Collider);