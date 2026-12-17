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
    
    AddActivity(activity) {
        this.activityList.push(activity);
        this.eDisplayList.appendChild(activity.listElement);
    }
}
customElements.define("b-activity-controller", ActivityController);