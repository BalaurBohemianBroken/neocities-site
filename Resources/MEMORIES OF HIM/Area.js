// Effectively, a <div> object with BMOH properties.
class Area extends BMOH {
    constructor() {
        super();
        this.positionedAbsolute = false;
        this.automaticSize = true;
    }
}
customElements.define("b-area", Area);