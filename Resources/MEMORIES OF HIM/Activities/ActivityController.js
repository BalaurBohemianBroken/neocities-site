// Represents the list of actions or thoughts, and their display area.
// Should be defined with two children, for eDisplayList and eDisplayContent
class ActivityController extends BMOH {
    eDisplayList = null;
    eDisplayContent = null;
    
    activityList = new Set();
    currentlySelected = null;
    
    constructor() {
        super();
        this.eDisplayList = this.getElementsByClassName('ActivityList')[0];
        this.eDisplayContent = this.getElementsByClassName('ActivityContent')[0];
    }
    
    AddActivity(activity) {
        this.activityList.add(activity);
        activity.listElement.addEventListener("click", () => {this.SelectActivity(activity)})
        activity.listElement.style.cursor = "pointer";
        this.eDisplayList.appendChild(activity.listElement);
    }
    
    SelectActivity(activity) {
        if (this.currentlySelected !== null) {
            // Cleanup
            console.log(this.eDisplayContent.firstChild);
            this.eDisplayContent.firstChild.remove();
            this.currentlySelected = null;
        }
        this.currentlySelected = activity;
        
        // Display current
        this.eDisplayContent.appendChild(activity.displayElement);
    }
}
customElements.define("b-activity-controller", ActivityController);