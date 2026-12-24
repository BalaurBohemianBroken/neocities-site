// TODO: Make an Action state where multiple actions are taking place at once, e.g. at a party.
// TODO: A mechanic that tracks how much time has passed, and changes events based on it. Maybe a failure condition for being slow?

// Activities encompass both Actions, such as work or sleep, and also Thoughts, such as MEMORIES OF HIM, or INSANITY.
// An activity being active means that it is subscribed to, and responds to, the passing of time.
// It displays a selectable panel in its chosen field, which when selected, displays text, and optionally clickable choices or card slots.
class BActivity {
    static _listElementHTML = StringToElement(`<div style="display: flex;
        height: 30px;">
  <p style="margin: auto; padding: 0 var(--text-padding) 0 var(--text-padding); width: 100%;"></p>
</div>`);
    
    name = "";
    content = "";
    
    activityController = null;
    listElement = null;
    listTextElement = null;
    displayElement = null;
    textElement = null;
    controlContent = null;
    cardContainer = null;  // Optional
    cardSlots = [];
    storedCards = [];  // Cards that are deposited onto the field when this activity is destroyed.
    
    priority = 0;
    
    alignRight = false;
    _enabled = true;  // A disabled activity does not have its OnProgress called, and is greyed out in its Controller.
    get enabled() {
        return this._enabled;
    }
    selected = false;  // Shows background.
    
    constructor(align_right) {
        // TODO: instead of setting align here, I can take it from activityController so it doesn't need to be explicitly passed. 
        this.alignRight = align_right;
        this.listElement = BActivity.CreateListElement(align_right);
        this.listTextElement = this.listElement.children[0];
        
        this.displayElement = BActivity.CreateDisplayElement(align_right);
        this.textElement = this.displayElement.getElementsByClassName("ActivityText")[0];
        this.controlContent = this.displayElement.getElementsByClassName("ActivityControls")[0];
    }
    
    Destroy() {
        try {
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
    
    SetName(name) {
        this.name = name;
        this.listTextElement.innerText = name;
    }
    
    SetContent(content) {
        // TODO: Fade in animation.
        this.content = content;
        // I want my linebreaks to be different heights to my line wraps.
        // afaik the only way to do this is to make each element something with spacing
        let cs = content.split("\n");
        let parsed_content = "";
        for (const c of cs) {
            parsed_content += `<p style='margin-bottom:10px;'>${c}</p>`;
        }
        this.textElement.innerHTML = parsed_content;
    }
    
    // == Events == //
    
    // Code to run when time progresses on this activity.
    OnProgress() {
        return null;
    }
    
    // Add a card slot to the description section of this activity.
    AddCardSlot() {
        if (this.cardContainer === null)
            this.InitCardContainer();
        let s = new BCardSlot();
        this.cardContainer.appendChild(s);
        this.cardSlots.push(s);
        return s;
    }
    
    // A collection of options to click on and select one.
    SpawnDecisions() {
        
    }
    
    SetSelected(selected) {
        this.selected = selected;
        if (this.selected) {
            this.listElement.style.background = BActivity.GetGradient(this.alignRight);
            for (const slot of this.cardSlots) {
                slot.SetVisible(this.selected);
                if (slot.grabbedCard === null)
                    continue;
                slot.grabbedCard.ReleaseClaimHidden(slot);
            }
        }
        else {
            this.listElement.style.background = "";
            for (const slot of this.cardSlots) {
                slot.SetVisible(this.selected);
                if (slot.grabbedCard === null)
                    continue;
                slot.grabbedCard.ClaimHidden(slot);
            }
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
    
    static GetGradient(align_right = false, opacity = 1) {
        if (align_right)
            return `radial-gradient(ellipse at 70%, rgba(119, 42, 155, ${opacity}) 0%, rgba(119, 42, 155, 0) 100%)`;
        return `radial-gradient(ellipse at 30%, rgba(119, 42, 155, ${opacity}) 0%, rgba(119, 42, 155, 0) 100%)`;
    }

    static CreateListElement(align_right = false) {
        let le = BActivity._listElementHTML.cloneNode(true);
        le.children[0].innerText = "DREAD.";
        if (align_right) {
            le.children[0].style.textAlign = "right";
            // le.style.background = BActivity.GetGradient(true, 1);
        }

        return le;
    }
    
    static CreateDisplayElement(align_right = false) {
        let de = document.createElement("div");
        de.classList.add("ActivityDisplayElement");
        de.style.display = "flex";
        de.style.height = "100%";
        de.style.gap = "5px";

        let controls = document.createElement("div");
        controls.classList.add("ActivityControls");
        controls.style.padding = "10px";
        controls.style.minWidth = "220px";
        controls.style.maxWidth = "220px";
        if (align_right)
            controls.style.borderRight = "2px solid #3d5bb8";
        else
            controls.style.borderLeft = "2px solid #3d5bb8";
        
        let p = document.createElement("div");
        p.classList.add("ActivityText");
        p.classList.add("Padded");
        // p.style.width = "100%";
        p.innerText = "If you see this, something has gone horribly wrong.";
        p.style.whiteSpace = "pre-line";

        if (align_right) {
            de.appendChild(controls);
            de.appendChild(p);   
        }
        else {
            de.appendChild(p);
            de.appendChild(controls);
        }
        return de;
    }
    
    InitCardContainer() {
        // For some reason, this overflows on the right side a couple pixels. Probably border shit.
        let d = document.createElement("div");
        d.classList.add("ActivityCardContainer");
        d.style.display = "grid";
        d.style.gridTemplateColumns = "50% 50%";
        d.style.gridTemplateRows = "auto auto";
        d.style.rowGap = "10px";
        d.style.columnGap = "5px";
        // d.style.width = BCardSlot.width * 2 + 5 + "px";
        this.cardContainer = d;
        this.controlContent.appendChild(d);
        return d;
    }
}