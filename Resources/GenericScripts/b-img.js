import { StringToElement } from '/Resources/GenericScripts/helpers.js';

let style_sheet = document.createElement("style");
style_sheet.textContent = `.BIMGCaption {
    text-align: center;
    padding: 4px;
}`;
document.head.appendChild(style_sheet);

// TODO: for some reason, position: fixed doesn't work on mobile
class BImg extends HTMLElement {
    static popupPrefab = StringToElement(`
<div style="position: fixed; width: 100vw; height: 100vh; background-color: #000000de; display: flex; justify-content: center; align-items: center; cursor: pointer; z-index: 9999; top: 0;">
  <div style="display: flex; flex-direction: column; margin: auto; max-width: 80vw; max-height: 80vh; z-index: 9999;">
    <img style="height: 100%; width: 100%; object-fit: contain;">
  </div>
</div>`);
    popupContainer = null;
    get img() {
        return this.querySelector(':scope > img');
    }
    get popupContent() {
        return this.popupContainer.children[0];
    }
    get popupImg() {
        return this.popupContent.children[0];
    }
    get caption() {
        return this.querySelector(':scope > p');
    }
    
    connectedCallback() {
        if (this.popupContainer == null)
            this.popupContainer = BImg.popupPrefab.cloneNode(true);
        if (this.caption !== null)
            this._SetupCaption(this.caption);
        if (this.img === null)
            this.appendChild(document.createElement("img"));

        // i almost always define my images by width. if i ever don't, i'll find a solution.
        if (!this.style.width)
            this.style.width = "100%";
        this.img.style.width = "100%";

        // Limitation note: this doesn't update if src is changed at runtime.
        this.img.src = this.getAttribute("src");
        this.popupImg.src = this.getAttribute("src");

        if (!this.hasAttribute("eager")) {
            this.img.setAttribute("loading", "lazy");
        }

        this.style.cursor = "pointer";
        this.img.src = this.getAttribute("src");
        // this.img.style.cssText = this.getAttribute("style");

        this.addEventListener("click", this.OpenImg.bind(this));
        this.popupContainer.addEventListener("click", this.CloseImg.bind(this));
        this.popupImg.addEventListener("click", this.CloseImg.bind(this));
    }
    
    _SetupCaption(caption) {
        caption.classList.add("BIMGCaption");
        this.popupContent.appendChild(caption);
    }
    
    OpenImg() {
        document.body.appendChild(this.popupContainer);
    }

    CloseImg() {
        this.popupContainer.remove();
    }
}
customElements.define("b-img", BImg);