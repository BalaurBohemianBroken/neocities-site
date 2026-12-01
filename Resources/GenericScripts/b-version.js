import { ElementFromString } from '/Resources/all.js';
import { RequestText } from '/Resources/GenericScripts/requests.js';

class BVersion extends HTMLElement {
    static popupPrefab = ElementFromString(`
<div style="position: fixed; width: 100vw; height: 100vh; min-width: 900px; background-color: #120120a3; display: flex; justify-content: center; align-items: center; cursor: pointer; z-index: 999999; top: 0;">
    <div style="width: 30%; height: 80%; background-color: #190020; overflow: scroll;">
    <p style="margin: 0; font-family: l-monospace-sub;">content!</p>
    </div>
</div>`);
    popupContainer = null;
    get popupContent() {
        return this.popupContainer.getElementsByTagName('p')[0];
    }
    versionData = "";

    constructor() {
        super();
        RequestText(this.getAttribute("src"), this.OnLoad.bind(this));
        this.popupContainer = BVersion.popupPrefab.cloneNode(true);
        this.style.fontFamily = "l-monospace-sub";
        this.style.cursor = "pointer";
        this.addEventListener("click", this.OpenVersion.bind(this));
        this.popupContainer.addEventListener("click", this.CloseVersion.bind(this));
    }
    
    OnLoad(data) {
        console.log(data);
        this.versionData = data;
        this.popupContent.innerText = data;
    }

    OpenVersion() {
        document.body.appendChild(this.popupContainer);
    }
    
    CloseVersion() {
        this.popupContainer.remove();
    }
}
customElements.define("b-version", BVersion);