import { ElementFromString } from '/Resources/all.js';
import { RequestText } from '/Resources/GenericScripts/requests.js';

class BVersion extends HTMLElement {
    static popupPrefab = ElementFromString(`
<div style="position: fixed; width: 100vw; height: 100vh; min-width: 900px; background-color: #120120a3; display: flex; justify-content: center; align-items: center; cursor: pointer; z-index: 999999; top: 0;">
    <div style="width: 30%; height: 80%; background-color: #190020; overflow: scroll;">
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

// this is MASSIVELY unnecessary for basic syntax highlighting
// buuut it's been a while since i wrote a lexer,
// and i want some practice before i write one for javascript
class Tokenizer {
    static lookupContext = {Version}
    startIndex = 0;
    index = 0;
    endIndex = 0;
    content = null;
    
    constructor(content = "", end_index = 0) {
        this.content = content;
        this.endIndex = end_index;
    }
    
    static CreateTokens(string) {
        while (index < string.length) {
            Version.CreateTokens();
        }
    }
}

class Version extends Tokenizer {
    iteration = null;
    separater = null;
    date = null;
    
    static CreateTokens(string) {
        let v = new Version();
        v.iteration = Iteration.CreateTokens(string);
        return false;
    }
}

class Iteration extends Tokenizer {
    static CreateTokens(string) {
        let match = string.match(/\d+/);
        if (!match) {
            return null;
        }
        return new Iteration(match[0], match.lastIndex);
    }
}

class VersionDate extends Tokenizer {
    static CreateTokens(string) {
        let match = string.match(/\d+/);
        if (!match) {
            return null;
        }
        return new VersionDate(match[0], match.lastIndex);
    }
}

class Separator extends Tokenizer {
    static CreateTokens(string) {
        let match = string.match(/\./);
        if (!match) {
            return null;
        }
        return new Separator(match[0], match.lastIndex);
    }
}