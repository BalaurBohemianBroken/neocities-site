import {RequestText} from "./requests.js";
import {CreateTokenStream} from "./Lexer/primitives.js";
import {GlobalContext, FileState} from "./Lexer/lexer.js";

function GetTokenHTML(primitive_stream, token_list) {
    primitive_stream.seek = 0;
    let tli = 0;
    let html = [];
    while (primitive_stream.seek < primitive_stream.tokens.length) {
        let next_token = token_list[tli++];
        
        // No remaining special tokens.
        if (next_token === undefined) {
            let end = primitive_stream.tokens.length;
            html.push(ReadFromArray(primitive_stream.tokens.slice(primitive_stream.seek, end)));
            break;
        }
        
        // Move seek up to next overriden token
        if (primitive_stream.seek < next_token.start)
            html.push(ReadFromArray(primitive_stream.tokens.slice(primitive_stream.seek, next_token.start)));
        
        // Display overriden tokens
        html.push(next_token.GetColoredString());
        primitive_stream.seek = next_token.end;
    }
    return html;
}

function ReadFromArray(array) {
    let str = "";
    for (let token of array) {
        str += token.GetColoredString();
    }
    return str;
}

class BJSLexer extends HTMLElement {
    static observedAttributes = ["src"];
    static _innerHTML = `
<div style="display: flex;">
    <pre style="width: 20px;"></pre>
    <pre style="flex-grow: 1; padding-left: 10px;"></pre>
</div>
`;
    static symbolCollapsed = "🞂";
    static symbolUncollapsed = "🞃";
    
    initialized = false;
    eContainer = null;
    eContent = null;
    eFolding = null;

    constructor() {
        super();
        this.innerHTML = BJSLexer._innerHTML;
        this.eContainer = this.children[0];
        this.eFolding = this.eContainer.children[0];
        this.eContent = this.eContainer.children[1];
        
        this.TryRun();
    }
    
    attributeChangedCallback(name, oldValue, newValue) {
        this.initialized = false;
        this.TryRun();
    }
    
    // sort of a hack, this makes sure it doesn't run on the initial load of the page.
    connectedCallback() {
        this.TryRun();
    }
    
    TryRun() {
        RequestText(this.getAttribute("src"), this.ParseJS.bind(this));
    }
    
    ParseJS(text) {
        if (this.initialized || !this.checkVisibility())
            return;
        this.initialized = true;
        this.eContent.innerHTML = "";
        
        let stream = CreateTokenStream(text);
        let state = new FileState(stream);
        GlobalContext.FillState(state);
        // let primitive_text = GetTokenHTML(stream, []);
        // let parsed_text = GetTokenHTML(stream, tokens);
        let token_strings = state.allTokens.map((t) => t.GetColoredString());
        this.eContent.innerHTML = token_strings.join("");
    }
}
customElements.define("b-js-lexer", BJSLexer);