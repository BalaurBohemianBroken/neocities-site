// TODO: Double click on card to flip it and reveal more info. This should not be explained to the player.
class BCard extends BMOH {
    static _innerHTML = `
        <div class="CardArt" style="width: 100%; border-radius: 10px 10px 0 0; background-color: #1d0d36; justify-content: center; align-content: center;"></div>
        <div class="CardNameContainer" style="width: 100%; display: flex; align-items: center; justify-content: center;">
            <p class="CardName" style="font-size: var(--text-mid);">INSIGHT</p>
        </div>`;
    
    static artHeight = 90;
    static nameHeight = 40;
    
    static width = 90;
    static height = BCard.artHeight + BCard.nameHeight;
    static get size() { return new Vector2(BCard.width, BCard.height); } 

    get cardNameContainer_e() {
        return this.getElementsByClassName("CardNameContainer")[0];
    }
    get cardName_e() {
        return this.getElementsByClassName("CardName")[0];
    }
    get cardArt_e() {
        return this.getElementsByClassName("CardArt")[0];
    }

    get name() {
        return this.cardName_e.innerText;
    }
    set name(val) {
        this.cardName_e.innerText = val;
    }
    
    static cardRegistry = new Set();
    
    collider = null;
    renderController = null;
    
    inCardSlot = null;

    moveTarget = null;
    moveMaxSpeed = 3000;
    moveMinSpeed = 100;
    moveRadiusSlow = 300;
    
    beingDragged = false;
    dragOffset = [0, 0];
    disposition = [];
    
    constructor(card_name, position) {
        super();
        BCard.cardRegistry.add(this);
        this.style.cssText = `display: flex; flex-direction: column; border-radius: 10px; background-color: #261e57; position: absolute;`;
        this.innerHTML = BCard._innerHTML;
        
        // This object is always a DOM child of this element.
        MOH.instance.playArea_e.appendChild(this);

        this.addEventListener("pointerdown", this.PointerDown);
        this.addEventListener("pointerup", this.PointerUp);
        this.name = card_name;
        this.position = position;
        
        this.renderController = new RenderController(this, "Card")
        
        MOH.update.add(this);
        
        this.width = BCard.width;
        this.height = BCard.height;
        this.cardArt_e.style.height = BCard.artHeight + "px";
        this.cardNameContainer_e.style.height = BCard.nameHeight + "px";
        
        this.AlignCenter();
        this.GenericCollider("Card");
    }
    
    Destroy() {
        this.remove();
        BCard.cardRegistry.delete(this);
        this.LeaveSlot();
        try {
            this.collider.Destroy();
        } catch (e) {
            console.warn(e);
        }
        try {
            this.renderController.Destroy();
        } catch (e) {
            console.warn(e);
        }
        try {
            MOH.update.delete(this);
        } catch (e) {
            console.warn(e);
        }
    }
    
    Update() {
        if (this.beingDragged) {
            this.FollowMouse();
        }
        else if (this.moveTarget) {
            this.MoveToward(this.moveTarget);
        }
    }
    
    PointerDown(event) {
        if (this.beingDragged || !this._enabled)
            return;
        if (this.inCardSlot !== null && this.inCardSlot.lock)
            return;
        this.StartDrag(event);
    }
    
    PointerUp(event) {
        if (!this.beingDragged) return;
        this.StopDrag();
        
        for (let col of Array.from(this.collider.collidingWith)) {
            // TODO FIX: for some reason cards aren't being kicked out when dropped on an invalid spot. 
            if (col.parent instanceof BCardSlot && this.TryEnterSlot(col.parent)) {
                return;
            }
        }
        
        // Bounds limitation
        let x = this.position.x;
        let y = this.position.y;
        let b = MOH.instance.playArea_e.bounds;
        let randomized_offset = RandomInt(3, 30);
        if (this.top < b.top)
            y = b.top - this.offsetY + randomized_offset;
        if (this.left < b.left)
            x = b.left - this.offsetX + randomized_offset;
        if (this.bottom > b.bottom)
            y = b.bottom + this.offsetY - randomized_offset;
        if (this.right > b.right)
            x = b.right + this.offsetX - randomized_offset;
        this.moveTarget = new Vector2(x, y);
    }

    // TODO: Limit positions the card can go. Prevent it from going off screen, overlapping UI elements.
    FollowMouse() {
        this.x = MOH.mousePosition.x + this.dragOffset.x;
        this.y = MOH.mousePosition.y + this.dragOffset.y;
    }
    
    StartDrag(event) {
        this.LeaveSlot();
        this.renderController.MoveToTop();
        this.dragOffset = new Vector2(this.x - event.pageX, this.y - event.pageY);
        this.beingDragged = true;
    }
    
    StopDrag() {
        this.beingDragged = false;
    }
    
    TryEnterSlot(card_slot) {
        if (!this._enabled)
            return false;
        // Returns whether entering slot was successful
        if (card_slot === this.inCardSlot)
            return false;
        // Can we leave our current slot, and can we enter the destination?
        if ((this.inCardSlot !== null && this.inCardSlot.lock) || !card_slot.CanEnterSlot(this) || !card_slot.TryEjectCard()) {
            return false;
        }
        this.StopDrag();
        if (this.inCardSlot !== null)
            this.inCardSlot.ReleaseCard();
        
        this.inCardSlot = card_slot;
        this.moveTarget = card_slot.middle;
        card_slot.grabbedCard = this;
        return true;
        
        // TODO: Grab sfx
    }
    
    LeaveSlot() {
        if (this.inCardSlot !== null) {
            this.ReleaseClaimHidden(this.inCardSlot);  // This gets set in BActivity when this element is removed from DOM.
            this.inCardSlot.grabbedCard = null;
        }
        this.inCardSlot = null;
        this.moveTarget = null;
    }
    
    MoveToward(point) {
        // Move card towards this point
        let delta = point.Subtract(this.position);
        if (delta.Magnitude() === 0)
            return;
        let distance = delta.Magnitude();
        let speed_mult = Math.min(distance / this.moveRadiusSlow, 1);
        let speed = this.moveMaxSpeed * speed_mult;
        speed = Math.max(this.moveMinSpeed, speed) * MOH.deltaS;
        let distance_to_move = Math.min(speed, distance);
        let move_vector = delta.Normalize().Multiply(distance_to_move);
        this.position = this.position.Add(move_vector);
    }
    
    MoveToSpawn() {
        this.moveTarget = SpawnZone.instance.GetSpace();
    }
    
    AddImage(path, background_hex = null) {
        let img = new MOHImg();
        img.src = path;
        img.width = BCard.width;
        img.height = BCard.artHeight;
        this.cardArt_e.style.padding = "0";
        if (background_hex) {
            this.cardArt_e.style.background = background_hex;
        }
        this.cardArt_e.appendChild(img);
    }
    
    AddText(text) {
        let p = document.createElement("p");
        p.style.textAlign = "center";
        p.innerText = text;
        this.cardArt_e.appendChild(p);
    }

    OnUseCard() {
        
    }
}
customElements.define("b-card", BCard);