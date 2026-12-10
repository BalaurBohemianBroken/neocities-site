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
    static lineHeight = 19;  // this was nightmarish
    linesHiddenCounter = [];
    lines = [];
    collapsibles = [];
    
    Init(linecount) {
        this.style.display = "flex";
        this.style.flexDirection = "column";

        for (let i = 0; i < linecount; i++) {
            let empty = document.createElement("div");
            empty.style.height = CollapseRegion.lineHeight + "px";
            empty.style.display = "block";
            this.lines[i] = empty;
        }
        this.linesHiddenCounter = Array(linecount).fill(0);
    }
    
    AddCollapsible(collapsible) {
        this.lines[collapsible.start] = collapsible;
        this.collapsibles.push(collapsible);
    }
    
    DisplayLines() {
        this.innerHTML = "";
        this.append(...this.lines);
    }

    HideLines(line_start, line_end) {
        for (let i = line_start; i < line_end; i++) {
            this.linesHiddenCounter[i] += 1;
            this.children[i].style.display = "none";
        }
    }

    ShowLines(line_start, line_end) {
        for (let i = line_start; i < line_end; i++) {
            this.linesHiddenCounter[i] -= 1;
            if (this.linesHiddenCounter[i] <= 0)
                this.children[i].style.display = "block";
        }
    }
}
customElements.define("b-js-lexer-collapse-region", CollapseRegion);

class Collapsible extends HTMLElement {
    static symbolCollapsed = "🞂";
    static symbolUncollapsed = "🞃";
    static _innerHTML = StringToElements(`
    <img src="/Resources/Terminus/uncollapsed.svg" width="19" height="19" style="cursor: pointer; display: block">${Collapsible.symbolUncollapsed}</img>
`);
    symbolE;
    
    collapseRegion;
    parent = null;
    childRegions = []
    start;
    end;
    block_id;
    folded = false;
    
    constructor(parent, block_id, start, end, collapse_region) {
        super();
        this.appendChild(Collapsible._innerHTML[0].cloneNode(true));
        this.symbolE = this.children[0];
        this.symbolE.addEventListener("click", this.ToggleFold.bind(this));
        
        this.collapseRegion = collapse_region;
        this.parent = parent;
        this.block_id = block_id;
        this.start = start;
        this.end = end;
        
        this.symbolE.style.filter = "invert(50%)";
        
        this.collapseRegion.AddCollapsible(this);
    }
    
    ToggleFold() {
        let block = document.getElementById(this.block_id);

        let ellipses = block.children[0];
        let content = block.children[1];

        if (!this.folded) {
            ellipses.style.display = "";
            content.style.display = "none";
            
            this.symbolE.style.transform = "rotate(-90deg)";
            this.collapseRegion.HideLines(this.start + 1, this.end+1);
        }
        else {
            ellipses.style.display = "none";
            content.style.display = "";

            this.symbolE.style.transform = "";
            this.collapseRegion.ShowLines(this.start + 1, this.end+1);
        }
        
        this.folded = !this.folded;
    }
}
customElements.define("b-js-lexer-collapsible", Collapsible);

class BJSLexer extends HTMLElement {
    static observedAttributes = ["src"];
    static _innerHTML = `
<div style="display: flex;">
    <b-js-lexer-collapse-region></b-js-lexer-collapse-region>
    <pre style="font-family: l-monospace-main; font-size: 14px; margin:0; flex-grow: 1; padding-left: 10px;"></pre>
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
                        if (current_region.childRegions.length > 0)
                            distance = distance - current_region.childRegions[current_region.childRegions.length - 1].end - 1;
                        else
                            distance = distance - current_region.start - 1;
                    }
                    else if (regions.length > 0) {
                        distance = distance - regions[regions.length - 1].end - 1;
                    }
                    
                    let r = new Collapsible(current_region, block.blockID, block_line_start, block_line_end, this.eFolding);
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
        
        this.eFolding.Init(state.lines);
        this.AddFolding(state);
        this.eFolding.DisplayLines();
        for (let c of this.eFolding.collapsibles)
            c.ToggleFold();
    }
}
customElements.define("b-js-lexer", BJSLexer);