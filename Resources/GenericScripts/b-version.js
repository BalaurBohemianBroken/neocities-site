import { ElementFromString } from '/Resources/all.js';
import { RequestText } from '/Resources/GenericScripts/requests.js';

class BVersion extends HTMLElement {
    static popupPrefab = ElementFromString(`
<div style="position: fixed; width: 100vw; height: 100vh; min-width: 900px; background-color: #120120a3; display: flex; justify-content: center; align-items: center; cursor: pointer; z-index: 999999; top: 0;">
    <div style="width: 70%; height: 80%; background-color: #190020; overflow: scroll;">
    <p style="margin: 5px; font-family: l-monospace-sub;">content!</p>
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
        this.versionData = data;
        this.popupContent.innerHTML = this.SyntaxHighlighting(data);
    }

    OpenVersion() {
        document.body.appendChild(this.popupContainer);
    }
    
    CloseVersion() {
        this.popupContainer.remove();
    }
    
    SyntaxHighlighting(string) {
        let new_string = "";
        let regex = /(\d+)\.(\d+)(.+)/g;
        let re;
        let hue = 60;
        let hue_shift = 60;
        let last_date = "";
        while ((re = regex.exec(string)) !== null) {
            // needlessly separated wrt performance, but a lil easier to read
            if (last_date !== re[2]) {
                hue = (hue + hue_shift) % 360;
                last_date = re[2];
            }
            new_string += `<span class="VersionCount">${re[1]}.</span>`;
            new_string += `<span class="VersionDate" style="color: hsl(${hue}, 60%, 50%);">${re[2]}</span>`;
            new_string += `<span class="VersionMessage">${re[3]}</span>`;
            new_string += "<br>";
        }
        new_string = new_string.slice(0, -1);
        return new_string;
    }
}
customElements.define("b-version", BVersion);

let styles = `
.VersionCount {
    color: aquamarine;
    font-size: 0.7em;
}

.VersionDate {
    font-size: 0.7em;
}

.VersionMessage {
    color: #4db0c0;   
    font-size: 0.85em; 
}
`;
let style_sheet = document.createElement("style");
style_sheet.textContent = styles;
document.head.appendChild(style_sheet);