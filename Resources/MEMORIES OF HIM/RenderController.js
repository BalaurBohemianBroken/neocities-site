class RenderLayer {
    static layers = {
        "": new RenderLayer(1, 1999, ""),
        "CardSlot": new RenderLayer(2000, 2999, "CardSlot"),
        "Card": new RenderLayer(3000, 3999, "Card"),
    }
    
    name = "";
    range = null;

    get size() {
        return this.range.y - this.range.x;
    }

    inLayer = [];

    constructor(from, to, name) {
        this.range = new Vector2(from, to);
        this.name = name;
    }

    UpdateRenderPositions() {
        for (let i = 0; i < this.inLayer.length; i++) {
            let rc = this.inLayer[i];
            rc.position = i;
        }
    }

    Add(rc) {
        this.inLayer.push(rc);
        rc.position = this.inLayer.length - 1;
    }

    Remove(rc) {
        this.inLayer.splice(rc.position, 1);
        this.UpdateRenderPositions();
    }

    MoveToTop(rc) {
        this.inLayer.splice(rc.position, 1);
        this.inLayer.push(rc);
        this.UpdateRenderPositions();
    }

    PositionToZ(position) {
        return position + this.range.x;
    }
}

class RenderController {
    _layer = null;
    _position = -1;
    get position() {
        return this._position;
    }
    set position(to) {
        this._position = to;
        this.parent.style.zIndex = this.positionGlobal;
    }
    get positionGlobal() {
        return this._layer.PositionToZ(this.position);
    }
    
    parent = null;

    constructor(parent, layer = "") {
        this.parent = parent;
        this.SetLayer(layer);
    }

    MoveToTop() {
        this._layer.MoveToTop(this);
    }

    SetLayer(layer_name) {
        if (this._layer != null) {
            this._layer.Remove(this);
        }
        this._layer = RenderLayer.layers[layer_name];
        this._layer.Add(this);
    }
    
    Destroy() {
        if (this._layer != null) {
            this._layer.Remove(this);
        }
    }
}