// Represents the list of actions or thoughts, and their display area.
// Should be defined with two children, for eDisplayList and eDisplayContent
class ActivityController extends BMOH {
    eDisplayList = null;
    eDisplayContent = null;
    
    activityList = [];
    currentlySelected = null;
    
    constructor() {
        super();
        this.eDisplayList = this.getElementsByClassName('ActivityList')[0];
        this.eDisplayContent = this.getElementsByClassName('ActivityContent')[0];
    }
    
    OnProgress() {
        for (const activity of this.activityList) {
            if (!activity.enabled)
                continue;
            activity.OnProgress();
        }
    }
    
    AddActivity(activity) {
        this.activityList.push(activity);
        activity.listElement.addEventListener("click", () => {this.SelectActivity(activity)})
        activity.listElement.style.cursor = "pointer";
        this.eDisplayList.appendChild(activity.listElement);
    }
    
    SelectFirstAvailable() {
        for (let a of this.activityList) {
            if (a.enabled) {
                this.SelectActivity(a);
                return;
            }
        }
    }
    
    SelectActivity(activity) {
        if (this.currentlySelected !== null) {
            // Cleanup
            this.eDisplayContent.removeChild(this.currentlySelected.displayElement);
            this.currentlySelected.SetSelected(false);
            this.currentlySelected = null;
        }
        this.currentlySelected = activity;
        if (this.currentlySelected === null) {
            this.SelectFirstAvailable();
            return;
        }
        
        this.currentlySelected.SetSelected(true);

        // Display current
        this.eDisplayContent.appendChild(activity.displayElement);
    }
}
customElements.define("b-activity-controller", ActivityController);