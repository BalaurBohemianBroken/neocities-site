// TODO: Make an Action state where multiple actions are taking place at once, e.g. at a party.
// TODO: A mechanic that tracks how much time has passed, and changes events based on it. Maybe a failure condition for being slow?

// Activities encompass both Actions, such as work or sleep, and also Thoughts, such as MEMORIES OF HIM, or INSANITY.
// An activity being active means that it is subscribed to, and responds to, the passing of time.
// It displays a selectable panel in its chosen field, which when selected, displays text, and optionally clickable choices or card slots.
class BActivity {
    static _listElementHTML = StringToElement(`<div style="display: flex;
        height: 30px;
        background: #772a9b;">
  <p style="margin: auto; padding-right: var(--text-padding); width: 100%;"></p>
</div>`);
    
    name = "DREAD.";
    content = "If you see this, something has gone horribly wrong.";
    
    listElement = null;
    displayElement = null;
    activityController = null;
    
    // See SetEnabled
    enabled = true;
    
    constructor(activity_controller, align_right = false) {
        this.listElement = BActivity.CreateListElement(align_right);
        this.displayElement = BActivity.CreateDisplayElement();
        this.activityController = activity_controller;
        this.activityController.AddActivity(this);
    }
    
    SetName(name) {
        this.name = name;
        this.listElement.children[0].innerText = name;
    }
    
    SetContent(content) {
        this.content = content;
        this.displayElement.getElementsByClassName("ActivityDisplayContent")[0].innerText = content;
    }
    
    // == Events == //
    
    // Code to run when time progresses on this activity.
    OnProgress() {
        return null;
    }
    
    // Add a card slot to the description section of this activity.
    SpawnCardSlot() {
        
    }
    
    // A collection of options to click on and select one.
    SpawnDecisions() {
        
    }

    static CreateListElement(align_right = false) {
        let le = BActivity._listElementHTML.cloneNode(true);
        le.children[0].innerText = "DREAD.";
        if (align_right) {
            le.children[0].style.textAlign = "right";
            le.style.background = "radial-gradient(ellipse at 70%, rgba(119, 42, 155, 1) 0%, rgba(119, 42, 155, 0) 100%)";
        }

        return le;
    }
    
    static CreateDisplayElement() {
        let de = document.createElement("div");
        de.classList.add("ActivityDisplayElement");
        let p = document.createElement("p");
        p.classList.add("ActivityDisplayContent");
        p.innerText = "If you see this, something has gone horribly wrong.";
        de.appendChild(p);
        return de;
    }
}