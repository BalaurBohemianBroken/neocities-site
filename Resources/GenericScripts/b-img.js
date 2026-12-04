import { ElementFromString } from '/Resources/all.js';

class BImg extends HTMLElement {
    static popupPrefab = ElementFromString(`
<div style="position: fixed; width: 100vw; height: 100vh; min-width: 900px; background-color: #120120a3; display: flex; justify-content: center; align-items: center; cursor: pointer; z-index: 9999; top: 0;">
    <img style="margin: auto; max-width: 80vw; max-height: 80vh; z-index: 9999;">
</div>`);
    popupContainer = null;
    img = null;
    get popupImg() {
        return this.popupContainer.getElementsByTagName('img')[0];
    }
    
    constructor() {
        super();
        this.innerHTML = null;
        this.popupContainer = BImg.popupPrefab.cloneNode(true);
        this.img = document.createElement("img");
        
        // Limitation note: this doesn't update if src is changed at runtime.
        this.img.src = this.getAttribute("src");
        this.popupImg.src = this.getAttribute("src");
        
        if (!this.hasAttribute("eager")) {
            this.img.setAttribute("loading", "lazy");
        }
        
        this.style.cursor = "pointer";
        this.img.src = this.getAttribute("src");
        this.img.style.cssText = this.getAttribute("style");
        
        this.addEventListener("click", this.OpenImg.bind(this));
        this.popupContainer.addEventListener("click", this.CloseImg.bind(this));
        this.popupImg.addEventListener("click", this.CloseImg.bind(this));
        
        this.appendChild(this.img);
    }
    
    OpenImg() {
        document.body.appendChild(this.popupContainer);
    }

    CloseImg() {
        this.popupContainer.remove();
    }
}
customElements.define("b-img", BImg);