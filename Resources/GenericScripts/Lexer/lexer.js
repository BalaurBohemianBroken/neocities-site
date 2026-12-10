import {AddCSS, EscapeHTML} from "../helpers.js";

let css = `
.Token {
    color: #F00;
    &.notype, &.block {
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
    
    static globalIndex = 0;
    index;  // Position in GlobalContext token list.

    constructor(stream, type, start, end = -1) {
        this.stream = stream;
        this.start = start;
        this.end = end;
        this.type = type;
        this.index = Token.globalIndex++;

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

class TokenBlockOpen extends Token {
    partner = null;
    
    CanFold() {
        if (!this.partner)
            return false;
        return Math.abs(this.partner.primitives[0].startLine - this.primitives[0].startLine) > 1;
    }

    GetColoredString() {
        if (this.CanFold()) {
            let tokenid = `token-block-${this.index}`;
            return `<span class="Token ${this.type}">${EscapeHTML(this.GetContent())}</span><span>...</span><span id="${tokenid}" style="display:none;">`;
        }
        return super.GetColoredString();
    }
}

class TokenBlockClose extends Token {
    partner = null;

    CanFold() {
        if (!this.partner)
            return false;
        return Math.abs(this.partner.primitives[0].startLine - this.primitives[0].startLine) > 1;
    }

    GetColoredString() {
        if (this.CanFold()) {
            return `</span><span class="Token ${this.type}">${EscapeHTML(this.GetContent())}</span>`;
        }
        return super.GetColoredString();
    }
}

class TokenEater {
    // A thing that consumes tokens from the 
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

        let bo = new TokenBlockOpen(stream, "block", second.index);
        state.BlockStart(bo);
        let found_tokens = [
            new Token(stream, "keyword", first.index),
            bo,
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
                let bc = new TokenBlockClose(stream, "block", token.index);
                state.BlockEnd(bc);
                found_tokens.push(bc);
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
        let b = new TokenBlockOpen(stream, "block", t.index);
        state.BlockStart(b)
        return [b];
    }
}

class EndBlock extends TokenEater {
    static GetTokens(stream, state) {
        let t = stream.Peek(1);
        if (!t || t.content !== "}")
            return null;
        stream.Eat(1);
        let b = new TokenBlockClose(stream, "block", t.index);
        state.BlockEnd(b);
        return [b];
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
        Token.globalIndex = 0;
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

class ContextState {
    imported = new Set();
    classes = new Set();
    variables = new Set();
    properties = new Set();
    functions = new Set();
}

class VariableState {
    // Javascript doesn't actually have a class scope, but I'm implementing one here.
    contexts = [];
    blocksQueue = [];  // Start blocks push to here. End blocks pop and match.
    blocksStart = [];

    constructor() {
        this.PushContext();
    }

    PushContext() {
        this.contexts.push(new ContextState());
    }
    PopContext() {
        this.contexts.pop();
    }

    BlockStart(block) {
        this.PushContext();
        this.blocksQueue.push(block);
        this.blocksStart.push(block);
    }
    BlockEnd(block) {
        this.PopContext();
        let partner = this.blocksQueue.pop();
        partner.partner = block;
        block.partner = partner;
    }
    
    AddImport(name) {
        this.contexts[0].imported.add(name);
    }
    HasImport(name) {
        for (let c of this.contexts) {
            if (c.imported.has(name))
                return true;
        }
        return false;
    }

    AddClass(name) {
        this.contexts[0].classes.add(name);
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

export {GlobalContext, VariableState};