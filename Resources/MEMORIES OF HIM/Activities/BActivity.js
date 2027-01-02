// TODO: Make an Action state where multiple actions are taking place at once, e.g. at a party.
// TODO: A mechanic that tracks how much time has passed, and changes events based on it. New opportunities open in town.

// Activities encompass both Actions, such as work or sleep, and also Thoughts, such as MEMORIES OF HIM, or INSANITY.
// An activity being active means that it is subscribed to, and responds to, the passing of time.
// It displays a selectable panel in its chosen field, which when selected, displays text, and optionally clickable choices or card slots.
class BActivity {
    static _listElementHTML = StringToElement(`
<b-area style="display: flex; height: 30px;">
  <p style="margin: auto; padding: 0 var(--text-padding) 0 var(--text-padding); width: 100%;">DREAD.</p>
</b-area>`);
    
    static _displayElementHTML = StringToElement(`
<b-area class="ActivityDisplayElement" style="display: flex; visibility: hidden; position: absolute; height: 100%; width: 100%; gap: 5px; flex-direction: column;">
    <b-area class="ActivityControls" style="padding: 10px; min-width: 220px; max-width: 220px;">
        <b-area class="ActivityCardContainer" style="position: relative; display: none; width: 100%; height: 100%"></b-area>
    </b-area>
    <b-area class="ActivityText Padded" style="width: 100%; white-space: pre-line;">If you see this, something has gone horribly wrong.</b-area>
</b-area>`)
    
    name = "";
    content = ""
    _contentFadeTime = 0;
    get contentFadeTime() { return this._contentFadeTime; }
    set contentFadeTime(value) {
        this._contentFadeTime = Math.max(value, 0);
        this.textElement.style.opacity = 1 - (this.contentFadeTime / this.contentFadeSet); 
    }
    contentFadeSet = 0.5;
    
    _activityController = null;
    get activityController() {
        return this._activityController;
    }
    set activityController(controller) {  // IDE says this isn't referenced, tested and proven wrong.
        this._activityController = controller;
        if (controller !== null)
            this.SetAlign(controller.alignment);
    }
    _alignment = null;
    
    listElement = null;
    listTextElement = null;
    displayElement = null;
    textElement = null;
    controlContent = null;
    cardContainer = null;
    cardContainerVisible = false;
    
    cardSlots = [];
    storedCards = [];  // Cards that are deposited onto the field when this activity is destroyed.
    
    priority = 0;
    
    _enabled = true;  // A disabled activity does not have its OnProgress called, and is greyed out in its Controller.
    get enabled() {
        return this._enabled;
    }
    selected = false;  // Shows background.
    
    constructor() {
        this.listElement = BActivity._listElementHTML.cloneNode(true);
        this.listTextElement = this.listElement.children[0];
        
        this.displayElement = BActivity._displayElementHTML.cloneNode(true);
        this.controlContent = this.displayElement.getElementsByClassName("ActivityControls")[0];
        this.cardContainer = this.controlContent.getElementsByClassName("ActivityCardContainer")[0];

        this.textElement = this.displayElement.getElementsByClassName("ActivityText")[0];
        
        MOH.update.add(this);
    }
    
    SetName(name) {
        this.name = name;
        this.listTextElement.innerText = name;
    }
    
    SetContent(content) {
        this.content = content;
        // I want my linebreaks to be different heights to my line wraps.
        // afaik the only way to do this is to make each element something with spacing
        let cs = content.split("\n");
        let parsed_content = "";
        for (const c of cs) {
            parsed_content += `<p style='margin-bottom:10px;'>${c}</p>`;
        }
        this.textElement.innerHTML = parsed_content;
        
        this.contentFadeTime = this.contentFadeSet;
    }
    
    SetAlign(alignment) {
        this._alignment = alignment;
        this.UpdateBackground();
        if (alignment === "left") {
            this.listElement.children[0].style.textAlign = "right";
            this.controlContent.style.borderRight = "2px solid #3d5bb8";
            this.controlContent.style.borderLeft = "";
            this.displayElement.style.flexDirection = "row";
        }
        else if (alignment === "right") {
            this.listElement.children[0].style.textAlign = "left";
            this.controlContent.style.borderRight = "";
            this.controlContent.style.borderLeft = "2px solid #3d5bb8";
            this.displayElement.style.flexDirection = "row-reverse";
        }
    }
    
    // == Engine events == //
    Update() {
        this.contentFadeTime -= MOH.deltaS;
    }
    
    OnMagnet() {
        for (const cs of this.cardSlots) {
            cs.OnProgress();
        }
    }
    
    // Code to run when time progresses on this activity.
    OnProgress() {
    }

    Destroy() {
        try {
            MOH.update.delete(this);
            if (this.activityController !== null) {
                this.activityController.RemoveActivity(this);
            }
            for (const slot of this.cardSlots) {
                slot.Destroy();
            }
            this.UnstoreAll();
        }
        catch (e) {
            console.warn(e);
        }
    }

    DebugUpdate() {}
    
    // Add a card slot to the description section of this activity.
    AddCardSlot(type_filters = null) {
        if (!this.cardContainerVisible) {
            this.cardContainerVisible = true;
            this.cardContainer.style.display = "block";
        }
        let s = new BCardSlot(type_filters);
        if (this.cardSlots.length % 2 === 0)
            s.style.left = "0";
        else
            s.style.right = "0";
        if (Math.floor(this.cardSlots.length / 2) === 0)
            s.style.top = "0";
        else
            s.style.bottom = "0";
        
        this.cardContainer.appendChild(s);
        this.cardSlots.push(s);
        return s;
    }
    
    // A collection of options to click on and select one.
    AddDecision() {
        
    }
    
    SetSelected(selected) {
        this.selected = selected;
        this.UpdateBackground();
        if (selected) {
            this.displayElement.style.visibility = "visible";
            this.contentFadeTime = this.contentFadeSet;
        }
        else
            this.displayElement.style.visibility = "hidden";
        
        for (const slot of this.cardSlots) {
            slot.SetVisible(this.selected);
            if (slot.grabbedCard === null)
                continue;
            
            if (selected)
                slot.grabbedCard.ReleaseClaimHidden(slot);
            else
                slot.grabbedCard.ClaimHidden(slot);
        }
    }
    
    SetEnabled(state) {
        this._enabled = state;
        if (!this.enabled) {
            this.listTextElement.style.color = "#888";
        }
        else {
            this.listTextElement.style.color = "#FFF";
        }
    }
    
    TransferSlotsToStored(store_on) {
        for (const slot of this.cardSlots) {
            if (slot.grabbedCard === null)
                continue;
            store_on.StoreCard(slot.grabbedCard);
        }
    }
    
    StoreCard(card) {
        if (card.inCardSlot) {
            card.inCardSlot.ReleaseCard();
        }
        card.SetEnabled(false);
        this.storedCards.push(card);
    }
    
    UnstoreAll() {
        for (const card of this.storedCards) {
            card.SetEnabled(true);
            card.MoveToSpawn();
        }
        this.storedCards = [];
    }
    
    UpdateBackground() {
        this.listElement.style.background = "";
        if (this.selected) {
            this.listElement.style.background = BActivity.GetGradient(this._alignment, 1);
        }
    }
    
    static GetGradient(alignment, opacity = 1) {
        if (alignment === "left")
            return `radial-gradient(ellipse at 70%, rgba(119, 42, 155, ${opacity}) 0%, rgba(119, 42, 155, 0) 100%)`;
        else if (alignment === "right")
            return `radial-gradient(ellipse at 30%, rgba(119, 42, 155, ${opacity}) 0%, rgba(119, 42, 155, 0) 100%)`;
        throw new Error(`Unknown alignment: ${alignment}`);
    }
}