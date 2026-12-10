import {RequestText} from "./requests.js";
import {CreateTokenStream} from "./Lexer/primitives.js";
import {GlobalContext, FileState} from "./Lexer/lexer.js";
import {StringToElements} from "./helpers.js";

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

class CollapseRegion extends HTMLElement {
    static lineHeight = 14;  // this was nightmarish
    static offsetVertical = 7;
    static symbolCollapsed = "🞂";
    static symbolUncollapsed = "🞃";
    static _innerHTML = StringToElements(`
    <span style="cursor: pointer;">${CollapseRegion.symbolUncollapsed}</span>
    <div></div>
    `);
    symbolE;
    containerE;
    
    parent = null;
    childRegions = []
    start;
    end;
    block_id;
    
    static test = 0;
    
    constructor(parent, block_id, start, end) {
        super();
        this.appendChild(CollapseRegion._innerHTML[0].cloneNode(true));
        this.appendChild(CollapseRegion._innerHTML[1].cloneNode(true));
        this.symbolE = this.children[0];
        this.containerE = this.children[1];
        
        this.parent = parent;
        if (this.parent !== null)
            this.parent.AddChild(this);
        this.block_id = block_id;
        this.start = start;
        this.end = end;
        
        this.symbolE.style.fontSize = "2em";
        this.symbolE.style.color = "#888";
        this.symbolE.style.position = "absolute";
        this.symbolE.style.top = this.start * CollapseRegion.lineHeight - CollapseRegion.offsetVertical + "px";
    }
    
    AddChild(child) {
        this.childRegions.push(child);
        this.containerE.appendChild(child);
    }
}
customElements.define("b-js-lexer-collapsible", CollapseRegion);

class BJSLexer extends HTMLElement {
    static observedAttributes = ["src"];
    static _innerHTML = `
<div style="display: flex;">
    <pre style="min-width: 10px; display: flex; position: relative;"></pre>
    <pre style="flex-grow: 1; padding-left: 10px;"></pre>
</div>
`;
    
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
    
    AddFolding(file_state) {
        // I'm pretty sure this implementation breaks if you have a collapse-end on the same level as a collapse-start, e.g.
        // } else {
        // however, it does not come up in my code much, no one will care
        let regions = [];
        let current_region = null;
        
        for (let block of file_state.blocksStart) {
            if (!block.CanFold())
                continue;

            let block_line_start = block.primitives[0].startLine;
            let block_line_end = block.partner.primitives[0].startLine;
            
            // See if this block is inside an existing region.
            while (true) {
                // Region contained within current region, or no current region
                if (current_region === null || current_region.end > block_line_start) {
                    let r = new CollapseRegion(current_region, block.blockID, block_line_start, block_line_end);
                    if (current_region === null)
                        regions.push(r);
                    current_region = r;
                    break;
                }
                // Two regions on the same line, skip this one.
                if (current_region.end === block_line_start) {
                    break;
                }
                // Region outside of current region
                if (current_region.end < block_line_start) {
                    current_region = current_region.parent;
                    continue;
                }
                
                console.trace("uh oh");
                break;
            }
            
            continue;
            // TODO: If I have multiple lexers this will break. As will token-block-id and any other static variable.
            let button_id = "block-fold-" + block.index;
            let fold_event = `BJSLexer.ToggleFold(${button_id}, ${block.blockID})`;
            lines[block_line_start] += `<span id="${button_id}" style="position: absolute; top: ${line_height * block_line_start}px"><span onclick="${fold_event}" style="cursor: pointer;">${BJSLexer.symbolUncollapsed}</span><span>`;
            lines[block_line_end] = `</span>` + lines[block_line_end];
            
            let e_block = document.getElementById(block.blockID);
            let ellipses = e_block.children[0];
            ellipses.addEventListener("click", function() {BJSLexer.ToggleFold(button_id, block.blockID)});
            ellipses.style.cursor = "pointer";
        }
        console.log(regions);
        this.eFolding.append(...regions);
    }
    
    static ToggleFold(button_id, block_id) {
        let block = document.getElementById(block_id);
        let button = document.getElementById(button_id);
        
        let ellipses = block.children[0];
        let content = block.children[1];
        
        if (ellipses.style.display === "none") {
            ellipses.style.display = "";
            content.style.display = "none";
            
            button.children[0].innerText = BJSLexer.symbolCollapsed;
            button.children[1].style.display = "none";
        }
        else {
            ellipses.style.display = "none";
            content.style.display = "";

            button.children[0].innerText = BJSLexer.symbolUncollapsed;
            button.children[1].style.display = "";
        }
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
        this.AddFolding(state);
    }
}
customElements.define("b-js-lexer", BJSLexer);