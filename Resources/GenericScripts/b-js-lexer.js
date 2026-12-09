import {RequestText} from "./requests.js";
import {CreateTokenStream} from "./Lexer/primitives.js";
import {AddCSS, EscapeHTML} from "./helpers.js";

let css = `
.Token {
    color: #F00;
    &.notype {
        color: #888;
    }
    &.variable {
        color: #2795a0;
    }
    &.class {
        color: green;
    }
    &.keyword {
        color: #4453cd;
    }
    &.import {
        color: #8F37C0;
    }
    &.property {
        color: #9e2e72;
    }
    &.function {
        color: #8F37C0;
    }
}`;
AddCSS(css);

const TokenTypes = new Set([
    "notype",
    "variable",
    "class",
    "import",
    "keyword",
    "property",
    "function",
])

class Token {
    static colors = {
        green: "#090",
        blue: "#4f4fc2",
        lightBlue: "#689ac7",
        orange: "#a9682f",
        pink: "#ee9cff",
        white: "#888",
        purple: "#9a399e"
    }
    
    get primitives() {
        return this.stream.tokens.slice(this.start, this.end);
    }
    get size() {
        return this.end - this.start;
    }
    stream;  // Reference to stream object.
    start;
    end;
    
    constructor(stream, type, start, end = -1) {
        this.stream = stream;
        this.start = start;
        this.end = end;
        this.type = type;
        
        if (end === -1)
            this.end = start + 1;
    }
    
    GetContent() {
        let p = this.primitives;
        let str = "";
        for (let token of p) {
            str += token.content;
        }
        return str;
    }

    GetColoredString() {
        return `<span class="Token ${this.type}">${EscapeHTML(this.GetContent())}</span>`;
    }
}

class Tokenizer {
    ParsePrimitives(tokens) {
        console.trace("not implemented!");
        return null;
    }
}

class TokenEater extends Tokenizer {
    // can't think of a better name atm
    regex;
    color = Token.colors.white;

    GetTokens(str, start_index) {
        let tokens = [];
        this.lastIndex = start_index;
        if (this.regex !== undefined) {
            tokens = this.GetMyToken(str, this.lastIndex);
            if (tokens === null && !this.isOptional) {
                return null;
            }
            if (tokens !== null) {
                this.lastIndex = tokens[tokens.length - 1].lastIndex;
            }
        }

        if (this.tokenOperator !== undefined) {
            let op = this.tokenOperator.GetTokens(str, this.lastIndex);
            if (op === null && !this.tokenOperator.isOptional) {
                return null;
            }
            else if (op !== null) {
                tokens = tokens.concat(op);
                this.lastIndex = tokens[tokens.length - 1].lastIndex;
            }
        }

        return tokens;
    }

    GetMyToken(str, start_index) {
        if (!this.regex.sticky) {
            console.error("Regex is not sticky, it will destroy everything!", this.regex, this);
            return null;
        }
        // Check regex to ensure this token is valid.
        this.regex.lastIndex = start_index;
        let match = this.regex.exec(str);
        if (match === null) {
            return null;
        }
        this.lastIndex = start_index + match[0].length;

        let t = new Token(match[0], this.lastIndex, this.color, this.constructor.name);
        return [t];
    }

    color_override(new_color) {
        this.color = new_color;
        return this;
    }
}

class TokenOperator extends Tokenizer {
    tokenizers = [];

    constructor() {
        super();
        this.tokenizers = Array.from(arguments);
    }

    GetTokenizer(index) {
        let tokenizer = this.tokenizers[index];
        if (tokenizer instanceof TokenOperator)
            return tokenizer;

        if (!Array.isArray(tokenizer)) {
            return new tokenizer();
        }

        let t = new tokenizer[0]();
        for (let i = 1; i < tokenizer.length; i++) {
            switch (tokenizer[i]) {
                case "optional":
                    t.isOptional = true;
                    break;
                case "terminal":
                    t.isTerminal = true;
                    break;
            }
        }
        return t;
    }
}

class TokenStack extends TokenOperator {
    // A token stack requires a terminal match to return the stack.

    GetTokens(string, start_index) {
        let tokens = [];
        this.lastIndex = start_index;
        for (let i = 0; i < Tokenizer.tokenChildLimit; i++) {
            let got_match = false;
            for (let j = 0; j < this.tokenizers.length; j++) {
                let tokenizer = this.GetTokenizer(j);
                let found_tokens = tokenizer.GetTokens(string, this.lastIndex);
                if (found_tokens !== null) {
                    this.lastIndex = tokenizer.lastIndex;
                    tokens = tokens.concat(found_tokens);
                    if (tokenizer.isTerminal) {
                        return tokens;
                    }
                    // Restart loop
                    got_match = true;
                    break;
                }
            }

            if (!got_match) {
                return null;
            }
        }
        return null;
    }
}

class TokenChain extends TokenOperator {
    // Returns true if it completes the chain, or if it matches a terminal token

    GetTokens(string, start_index) {
        this.lastIndex = start_index;
        let tokens = [];
        for (let i = 0; i < this.tokenizers.length; i++) {
            let tokenizer = this.GetTokenizer(i);
            let found_tokens = tokenizer.GetTokens(string, this.lastIndex);
            if (found_tokens !== null) {
                this.lastIndex = tokenizer.lastIndex;
                tokens = tokens.concat(found_tokens);
                if (tokenizer.isTerminal) {
                    return tokens;
                }
                continue;
            }
            if (tokenizer.isOptional) {
                continue;
            }
            return null;
        }
        return tokens;
    }
}

class ClassReference extends TokenEater {
    static GetTokens(stream, state) {
        let re = /(class|extends|new)$/;
        let [first, second] = stream.Peek(2);
        if (!first || !second || first.type !== "keyword" || second.type !== "name")
            return null;
        if (!re.exec(first.content))
            return null;

        stream.Eat(2);
        state.AddClass(second.content);
        return [
            new Token(stream, "keyword", first.index),
            new Token(stream, "class", second.index),
        ]
    }
}

class Import extends TokenEater {
    static GetTokens(stream, state) {
        let [first, second] = stream.Peek(2);
        if (!first || !second || first.content !== "import" || second.content !== "{")
            return null;
        
        let found_tokens = [
            new Token(stream, "keyword", first.index),
            new Token(stream, "notype", second.index),
        ];
        
        let offset = 2;
        let token = stream.Peek(1, offset++);
        let autobreak = 50;
        for (autobreak > 0; autobreak--;) {
            if (token === undefined)
                return null;
            
            if (token.type === "name") {
                state.AddImport(token.content)
                found_tokens.push(new Token(stream, "import", token.index));
            }
            else if (token.content === "}") {
                found_tokens.push(new Token(stream, "notype", token.index));
                break;
            }
            else if (token.content === ",") {
                found_tokens.push(new Token(stream, "notype", token.index));
            }
            else {
                // uh oh we didn't expect this!
                console.error("Unexpected token in Import expression.", token, found_tokens);
                return null;
            }
            token = stream.Peek(1, offset++);
        }
        if (autobreak <= 0) {
            console.trace("Hit autobreak on Import");
            return null;
        }
        
        let from_keyword = stream.Peek(1, offset++);
        if (!from_keyword || from_keyword.content !== "from") {
            console.error("Expected keyword 'from' in import!", token);
            return null;
        }
        found_tokens.push(new Token(stream, "keyword", from_keyword.index));
        stream.Eat(offset);
        return found_tokens;
    }
}

class VariableDeclaration extends TokenEater {
    static GetTokens(stream, state) {
        let re = /(const|var|let)$/;
        let [first, second] = stream.Peek(2);
        if (!first || !second || first.type !== "keyword" || second.type !== "name")
            return null;
        let match = re.exec(first.content);
        if (!match)
            return null;

        stream.Eat(2);
        state.AddVariable(second.content);
        return [
            new Token(stream, "keyword", first.index),
            new Token(stream, "variable", second.index),
        ]
    }
}

class VariableAssignment extends TokenEater {
    static GetTokens(stream, state) {
        let re = /(\+=|-=|\/=|\*\*=|\*=|%=|=)$/;
        let [first, second] = stream.Peek(2);
        if (!first || !second || first.type !== "name" || second.type !== "symbol")
            return null;

        let match = re.exec(second.content);
        if (!match)
            return null;

        stream.Eat(2);
        state.AddVariable(first.content);
        return [
            new Token(stream, "variable", first.index),
            new Token(stream, "notype", second.index),
        ]
    }
}

class FunctionUsage extends TokenEater {
    static GetTokens(stream, state) {
        let [first, second] = stream.Peek(2);
        if (!first || !second || first.type !== "name" || second.content !== "(")
            return null;
        
        state.AddFunction(first.content);
        stream.Eat(2);
        return [
            new Token(stream, "function", first.index),
        ]
    }
}

class ContextlessName extends TokenEater {
    static GetTokens(stream, state) {
        // TODO: Maybe add these to a list that gets parsed later, to account for later definitions
        let token = stream.Peek(1);
        if (!token || token.type !== "name")
            return null;
        if (state.HasProperty(token.content)) {
            stream.Eat(1);
            return [new Token(stream, "property", token.index)];
        }
        if (state.HasImport(token.content)) {
            stream.Eat(1);
            return [new Token(stream, "import", token.index)];
        }
        if (state.HasClass(token.content)) {
            stream.Eat(1);
            return [new Token(stream, "class", token.index)];
        }
        if (state.HasFunction(token.content)) {
            stream.Eat(1);
            return [new Token(stream, "function", token.index)];
        }
        if (state.HasVariable(token.content)) {
            stream.Eat(1);
            return [new Token(stream, "variable", token.index)];
        }
        return null;
    }
}

class PropertyDeclaration extends TokenEater {
    static GetTokens(stream, state) {
        let [first, second] = stream.Peek(2);
        if (!first || (first.content !== "get" && first.content !== "set")
        || !second || second.type !== "name")
            return null;
        
        stream.Eat(2);
        state.AddProperty(second.content);
        return [
            new Token(stream, "keyword", first.index),
            new Token(stream, "property", second.index)
        ];
    }
}

class StartBlock extends TokenEater {
    static GetTokens(stream, state) {
        let t = stream.Peek(1);
        if (!t || t.content !== "{")
            return null;
        stream.Eat(1);
        state.PushContext();
        return null;
    }
}

class EndBlock extends TokenEater {
    static GetTokens(stream, state) {
        let t = stream.Peek(1);
        if (!t || t.content !== "}")
            return null;
        stream.Eat(1);
        state.PopContext();
        return null;
    }
}

class GlobalContext {
    static tokenizers = [
        Import,
        ClassReference,
        PropertyDeclaration,
        VariableDeclaration,
        VariableAssignment,
        ContextlessName,
        FunctionUsage,
        StartBlock,
        EndBlock,
    ];
    
    static GetTokens(stream, state) {
        let iteration_limit = 10000;
        let found_tokens = [];
        for (let i = 0; i < iteration_limit; i++) {
            let found_any_tokens = false;
            for (let tokenizer of GlobalContext.tokenizers) {
                let tokens = tokenizer.GetTokens(stream, state);
                if (tokens === null)
                    continue;
                // console.log(tokenizer);
                found_tokens = found_tokens.concat(tokens);
                found_any_tokens = true;
                break;
            }
            
            if (!found_any_tokens)
                stream.Eat(1);
        }
        return found_tokens;
    }
}

class ContextVariables {
    imported = new Set();
    classes = new Set();
    variables = new Set();
    properties = new Set();
    functions = new Set();
}

class State {
    // Javascript doesn't actually have a class scope, but I'm implementing one here.
    contexts = [];
    
    constructor() {
        this.PushContext();
    }
    
    PushContext() {
        this.contexts.push(new ContextVariables());
    }
    
    PopContext() {
        this.contexts.pop();
        console.log("Destroyed context!")
    }
    
    AddImport(name) {
        this.contexts[this.contexts.length-1].imported.add(name);
    }
    HasImport(name) {
        for (let c of this.contexts) {
            if (c.imported.has(name))
                return true;
        }
        return false;
    }
    
    AddClass(name) {
        this.contexts[this.contexts.length-1].classes.add(name);
    }
    HasClass(name) {
        for (let c of this.contexts) {
            if (c.classes.has(name))
                return true;
        }
        return false;
    }

    AddVariable(name) {
        this.contexts[this.contexts.length-1].variables.add(name);
    }
    HasVariable(name) {
        for (let c of this.contexts) {
            if (c.variables.has(name))
                return true;
        }
        return false;
    }

    AddProperty(name) {
        this.contexts[this.contexts.length-1].properties.add(name);
    }
    HasProperty(name) {
        for (let c of this.contexts) {
            if (c.properties.has(name))
                return true;
        }
        return false;
    }

    AddFunction(name) {
        this.contexts[this.contexts.length-1].functions.add(name);
    }
    HasFunction(name) {
        for (let c of this.contexts) {
            if (c.functions.has(name))
                return true;
        }
        return false;
    }
}

function CreateColoredString(primitive_stream, token_list) {
    primitive_stream.seek = 0;
    let tli = 0;
    let string = "";
    while (primitive_stream.seek < primitive_stream.tokens.length) {
        let next_token = token_list[tli++];
        
        // No remaining special tokens.
        if (next_token === undefined) {
            let end = primitive_stream.tokens.length;
            string += ReadFromArray(primitive_stream.tokens.slice(primitive_stream.seek, end));
            break;
        }
        
        // Move seek up to next overriden token
        if (primitive_stream.seek < next_token.start)
            string += ReadFromArray(primitive_stream.tokens.slice(primitive_stream.seek, next_token.start));
        
        // Display overriden tokens
        string += next_token.GetColoredString();
        primitive_stream.seek = next_token.end;
    }
    return string;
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
        if (this.initialized || !this.checkVisibility())
            return false;
        this.initialized = true;
        RequestText(this.getAttribute("src"), this.ParseJS.bind(this));
    }
    
    ParseJS(text) {
        this.innerHTML = "";
        let stream = CreateTokenStream(text);
        let tokens = GlobalContext.GetTokens(stream, new State());
        let new_text = CreateColoredString(stream, tokens);
        let container = document.createElement("pre");
        container.innerHTML = new_text;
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