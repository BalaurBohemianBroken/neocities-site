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
        if (!this.usingMCT)
            return;
        if (this._currentTemplate.onprogress !== null)
            this._currentTemplate.onprogress();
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
        this.DisplayCardSlot(s);
        
        return s;
    }
    
    DisplayCardSlot(card_slot) {
        if (!this.cardContainerVisible) {
            this.cardContainerVisible = true;
            this.cardContainer.style.display = "block";
        }

        if (this.cardSlots.length % 2 === 0)
            card_slot.style.left = "0";
        else
            card_slot.style.right = "0";
        if (Math.floor(this.cardSlots.length / 2) === 0)
            card_slot.style.top = "0";
        else
            card_slot.style.bottom = "0";

        this.cardContainer.appendChild(card_slot);
        this.cardSlots.push(card_slot);
        card_slot.SetEnabled(true); 
        if (!this.selected)
            card_slot.ClaimHidden(this);
        return card_slot;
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
            if (selected)
                slot.ReleaseClaimHidden(this);
            else
                slot.ClaimHidden(this);
            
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
        // This is done in reverse because removing earlier cards can effect later slots.
        for (let i = this.cardSlots.length - 1; i >= 0; i--) {
            let slot = this.cardSlots[i];
            if (slot.grabbedCard === null)
                continue;
            store_on.StoreCard(slot.grabbedCard);
        }
    }
    
    StoreCard(card) {
        card.OnUseCard();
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
    
    ProduceDispositionCard(name, dispositions) {
        // TODO: Spawn the card at the list element. 
        let c = new CardDisposition(name, new Vector2(0, 0), dispositions);
        c.MoveToSpawn();
    }
    
    UpdateBackground() {
        this.listElement.style.background = "";
        if (this.selected) {
            this.listElement.style.background = BActivity.GetGradient(this._alignment, 1);
        }
    }
    
    TransitionToActivity(next_activity, transfer_cards = true) {
        // We're gonna be manipulating the slots, so we don't want them changing around.
        for (const slot of this.cardSlots) {
            slot.dontCallGrabbedCard = true;
        }
        
        next_activity.SetName(this.name);
        if (transfer_cards) {
            this.TransferSlotsToStored(next_activity);
            next_activity.storedCards = next_activity.storedCards.concat(this.storedCards);
            this.storedCards = [];
        }
        this.activityController.AddActivity(next_activity);
        if (this.selected) {
            this.activityController.SelectActivity(next_activity);
        }
        this.Destroy();
    }
    
    static GetGradient(alignment, opacity = 1) {
        if (alignment === "left")
            return `radial-gradient(ellipse at 70%, rgba(119, 42, 155, ${opacity}) 0%, rgba(119, 42, 155, 0) 100%)`;
        else if (alignment === "right")
            return `radial-gradient(ellipse at 30%, rgba(119, 42, 155, ${opacity}) 0%, rgba(119, 42, 155, 0) 100%)`;
        throw new Error(`Unknown alignment: ${alignment}`);
    }
    
    // stuff used for MainCardTemplate
    usingMCT = false;
    slotMain = null;  // Used for a standardized setup, where the main slot decides the action and others fund it.
    _transitionDefault = null;
    _currentTemplate = null;
    _transitions = [];
    _transitionInitTypes = [];
    
    SetupMainCardTemplate(transition_default, activity_transition_templates) {
        this.usingMCT = true;
        this._transitionDefault = transition_default;
        
        this._transitions = activity_transition_templates;
        for (const transition of this._transitions) {
            this._transitionInitTypes.push(transition.initType);
        }
        
        this.slotMain = this.AddCardSlot(this._transitionInitTypes);
        this.slotMain.onGrabbedCard.add(this._OnCardGrabbedMCT.bind(this));
        
        this._ApplyMCTTemplate(transition_default);
    }
    
    _ApplyMCTTemplate(template) {
        // Remove all but main card slot, and empty slots.
        for (let i = this.cardSlots.length - 1; i > 0; i--) {
            let slot = this.cardSlots[i];
            slot.SetEnabled(false);
            slot.TryEjectCard(true);
            this.cardContainer.removeChild(slot);
        }
        this.cardSlots.splice(1);
        
        // Add slots if necessary.
        if (template.slots !== undefined) {
            for (const slot of template.slots) {
                this.DisplayCardSlot(slot);
            }
        }
        
        this.SetContent(template.content);
        this._currentTemplate = template;
    }
    
    _OnCardGrabbedMCT(slot, card) {
        // MCT only cares about changes to the main slot. Others are to fund.
        if (slot !== this.cardSlots[0])
            return;
        
        if (card === null) {
            this._ApplyMCTTemplate(this._transitionDefault);
            return;
        }
        
        for (let i = 0; i < this._transitionInitTypes.length; i++) {
            let type = this._transitionInitTypes[i];
            let transition = this._transitions[i];
            if (card instanceof type) {
                this._ApplyMCTTemplate(transition);
                return;
            }
        }
        console.trace("Could not find transition type matching card type!", card);
    }
}

class ActivityTransitionTemplateDefault {
    content = null;  // Displayed in content box.
    onprogress = null;  // Callback to run during OnProgress.

    constructor(content, onprogress = null) {
        this.content = content;
        this.onprogress = onprogress;
    }
}

// This is used for a template setup, in which slotMain decides what action is done, and creates transition states.
class ActivityTransitionTemplate extends ActivityTransitionTemplateDefault {
    initType = null;  // A type that triggers this template to be used.
    slots = [];  // Card slots to add when this state is used.
    
    constructor(init_type, content, slots, onprogress = null) {
        super(content, onprogress)
        this.initType = init_type;
        this.slots = slots;
    }
}