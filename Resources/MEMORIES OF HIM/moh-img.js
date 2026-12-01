// based on: https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_custom_elements
class MOHImg extends HTMLImageElement {
    // static observedAttributes = ['src'];
    
    constructor() {
        super();
        this.draggable = false;
    }
    
    // attributeChangedCallback(name, oldValue, newValue) {
    //     if (name === "src") {
    //         this.src = newValue
    //     }
    // }
}
customElements.define("moh-img", MOHImg, { extends: 'img' });