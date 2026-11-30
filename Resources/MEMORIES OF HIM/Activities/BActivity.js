// TODO: Make an Action state where multiple actions are taking place at once, e.g. at a party.

// Activities encompass both Actions, such as work or sleep, and also Thoughts, such as MEMORIES OF HIM, or INSANITY.
// An activity being active means that it is subscribed to, and responds to, the passing of time.
// It displays a selectable panel in its chosen field, which when selected, displays text, and optionally clickable choices or card slots.
class BActivity extends BMOH {
    // TODO: A mechanic that tracks how much time has passed, and changes events based on it. Maybe a failure condition for being slow?
    
    name = "DREAD.";
    content = "If you see this, something has gone horribly wrong.";
    
    // See SetEnabled
    enabled = true;
    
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
}
customElements.define("b-activity", BActivity);

class BActivityOption extends BMOH {
    static _innerHTML = `<p style="margin: auto; padding-right: var(--text-padding); text-align: right; width: 100%;">activity name</p>`;

    constructor(parent) {
        super();
        parent.appendChild(this);
        this.style.cssText = `display: flex; height: 30px; background: #772a9b; background: radial-gradient(ellipse at 70%, rgba(119, 42, 155, 1) 0%, rgba(119, 42, 155, 0) 100%)`;
        this.innerHTML = BActivityOption._innerHTML;
    }

    connectedCallback() {
    }

    disconnectedCallback() {

    }
}
customElements.define("b-activity-option", BActivityOption);