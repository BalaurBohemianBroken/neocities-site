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
    static offsetVertical = 0;
    static symbolCollapsed = "🞂";
    static symbolUncollapsed = "🞃";
    static _innerHTML = StringToElements(`
    <img src="/Resources/Terminus/uncollapsed.svg" width="14" height="14" style="cursor: pointer; display: block">${CollapseRegion.symbolUncollapsed}</img>
    <div style="display: flex; flex-direction: column;"></div>
    `);
    symbolE;
    containerE;
    
    parent = null;
    childRegions = []
    start;
    end;
    distanceFromLastCollapse;
    block_id;
    folded = false;
    
    constructor(parent, block_id, start, end, distance) {
        super();
        this.appendChild(CollapseRegion._innerHTML[0].cloneNode(true));
        this.appendChild(CollapseRegion._innerHTML[1].cloneNode(true));
        this.symbolE = this.children[0];
        this.containerE = this.children[1];
        
        this.symbolE.addEventListener("click", this.ToggleFold.bind(this));
        
        // For some god forsaken reason, the default height is 16px, even though the contents are only 14px.
        // this.style.height = CollapseRegion.lineHeight + "px";
        this.parent = parent;
        if (this.parent !== null)
            this.parent.AddChild(this);
        this.block_id = block_id;
        this.start = start;
        this.end = end;
        this.distanceFromLastCollapse = distance;
        
        this.symbolE.style.filter = "invert(50%)";
        // this.symbolE.style.position = "absolute";
        this.symbolE.style.height = CollapseRegion.lineHeight + "px";
        this.symbolE.style.top = this.start * CollapseRegion.lineHeight - CollapseRegion.offsetVertical + "px";
        
        this.style.paddingTop = distance * CollapseRegion.lineHeight + "px";
        
        this.ToggleFold();
    }
    
    AddChild(child) {
        this.childRegions.push(child);
        this.containerE.appendChild(child);
    }
    
    ToggleFold() {
        let block = document.getElementById(this.block_id);

        let ellipses = block.children[0];
        let content = block.children[1];

        if (!this.folded) {
            ellipses.style.display = "";
            content.style.display = "none";
            
            this.symbolE.style.transform = "rotate(-90deg)";
            this.containerE.style.display = "none";
        }
        else {
            ellipses.style.display = "none";
            content.style.display = "";

            this.symbolE.style.transform = "";
            this.containerE.style.display = "flex";
        }
        
        this.folded = !this.folded;
    }
}
customElements.define("b-js-lexer-collapsible", CollapseRegion);

class BJSLexer extends HTMLElement {
    static observedAttributes = ["src"];
    static _innerHTML = `
<div style="display: flex;">
    <div style="display: flex; flex-direction: column;"></div>
    <pre style="margin:0; flex-grow: 1; padding-left: 10px;"></pre>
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
                    let distance = block_line_start;
                    if (current_region) {
                        distance = distance - current_region.start - 1;
                    }
                    else if (regions.length > 0) {
                        distance = distance - regions[regions.length - 1].end - 1;
                    }
                    
                    let r = new CollapseRegion(current_region, block.blockID, block_line_start, block_line_end, distance);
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
        }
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