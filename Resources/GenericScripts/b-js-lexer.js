import {RequestText} from "./requests.js";
import {CreateTokenStream} from "./Lexer/primitives.js";
import {GlobalContext, VariableState} from "./Lexer/lexer.js";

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
    initialized = false;

    constructor() {
        super();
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
            return false;
        this.initialized = true;
        this.innerHTML = "";
        let stream = CreateTokenStream(text);
        let state = new VariableState();
        let tokens = GlobalContext.GetTokens(stream, state);
        let primitive_text = GetTokenHTML(stream, []);
        let parsed_text = GetTokenHTML(stream, tokens);
        // AddCollapsing(null, parsed_text, state);
        let container = document.createElement("pre");
        container.innerHTML = parsed_text.join("");
        this.appendChild(container);
        
        // let context = new GlobalContext();
        // let tokens = context.GetTokens(text, 0);
        //
        // text = "";
        // for (let token of tokens) {
        //     text += token.GetColoredString();
        // }
        // let container = document.createElement("pre");
        // container.innerHTML = text;
        // this.appendChild(container);
    }
}
customElements.define("b-js-lexer", BJSLexer);