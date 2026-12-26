// Represents the list of actions or thoughts, and their display area.
// Should be defined with two children, for eDisplayList and eDisplayContent
class ActivityController extends BMOH {
    eDisplayList = null;
    eDisplayContent = null;
    
    activityList = [];
    currentlySelected = null;
    alignment = null;
    
    constructor(alignment) {
        super();
        this.eDisplayList = this.getElementsByClassName('ActivityList')[0];
        this.eDisplayContent = this.getElementsByClassName('ActivityContent')[0];
        this.eDisplayContent.style.position = "relative";
        this.alignment = alignment;
    }
    
    OnProgress() {
        super.OnProgress();
        for (const activity of this.activityList) {
            if (!activity.enabled)
                continue;
            activity.OnProgress();
        }
    }

    OnMagnet() {
        super.OnMagnet();
        for (const activity of this.activityList) {
            if (!activity.enabled)
                continue;
            activity.OnMagnet();
        }
    }
    
    AddActivity(activity) {
        activity.activityController = this;
        this.activityList.push(activity);
        activity.listElement.addEventListener("click", () => {this.SelectActivity(activity)})
        activity.listElement.style.cursor = "pointer";
        this.eDisplayList.appendChild(activity.listElement);
        this.eDisplayContent.appendChild(activity.displayElement);
        
        this.SortList();
    }
    
    RemoveActivity(activity) {
        let i = this.activityList.indexOf(activity);
        if (i === -1) {
            console.trace("Failed to remove activity from controller:", activity);
            return;
        }
        
        let removed = this.activityList.splice(i, 1)[0];
        removed.activityController = null;
        removed.listElement.onclick = null;
        this.eDisplayList.removeChild(removed.listElement);
        if (removed === this.currentlySelected) {
            this.Deselect();
            this.SelectFirstAvailable();
        }

        this.SortList();
    }
    
    SortList() {
        this.activityList.sort((a, b) => b.priority - a.priority);
        this.eDisplayList.innerHTML = '';
        for (let activity of this.activityList) {
            this.eDisplayList.appendChild(activity.listElement);
        }
    }
    
    SelectFirstAvailable() {
        this.Deselect();  // Selects null if nothing is available.
        for (let a of this.activityList) {
            this.SelectActivity(a);
            return;
        }
    }
    
    Deselect() {
        if (this.currentlySelected !== null) {
            // Cleanup
            this.currentlySelected.SetSelected(false);
            this.currentlySelected = null;
        }
    }
    
    SelectActivity(activity) {
        this.Deselect();
        this.currentlySelected = activity;
        if (this.currentlySelected === null) {
            this.SelectFirstAvailable();
            return;
        }
        
        this.currentlySelected.SetSelected(true);
    }
}
customElements.define("b-activity-controller", ActivityController);