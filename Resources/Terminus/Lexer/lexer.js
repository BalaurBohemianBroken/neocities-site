import {AddCSS, EscapeHTML} from "/Resources/GenericScripts/helpers.js";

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
    stream;  // Reference to PrimitiveTokenStream the base tokens come from.
    start;
    end;
    length;
    get content() {
        let p = this.primitives;
        let str = "";
        for (let token of p) {
            str += token.content;
        }
        return str;
    }

    // Filled when added to a FileState
    index;
    fileState;

    constructor(stream, type, start, end = -1) {
        this.stream = stream;
        this.start = start;
        this.end = end;
        this.type = type;

        if (end === -1)
            this.end = start + 1;
        this.length = this.end - this.start;
    }

    GetColoredString() {
        return `<span class="Token ${this.type}">${EscapeHTML(this.content)}</span>`;
    }
}

class TokenBlockOpen extends Token {
    partner = null;
    get blockID() { return `token-block-${this.index}` };
    
    CanFold() {
        if (!this.partner)
            return false;
        return Math.abs(this.partner.primitives[0].startLine - this.primitives[0].startLine) > 1;
    }

    GetColoredString() {
        return super.GetColoredString() + `<span id="${this.blockID}"><span style="display:none;">...</span><span>`;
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
        return `</span></span>` + super.GetColoredString();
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

    static FillState(state) {
        Token.globalIndex = 0;
        let iteration_limit = 10000;
        for (iteration_limit > 0; iteration_limit--;) {
            if (state.primitiveStream.isExhausted)
                break;
            
            let found_any_tokens = false;
            for (let tokenizer of GlobalContext.tokenizers) {
                let tokens = tokenizer.GetTokens(state.primitiveStream, state);
                if (tokens === null)
                    continue;
                // console.log(tokenizer);
                state.AddTokens(tokens);
                found_any_tokens = true;
                break;
            }

            if (!found_any_tokens)
                state.primitiveStream.Eat(1, false);
        }
        if (iteration_limit <= 0)
            console.trace("Hit iteration limit!!");
        
        return state;
    }
}

class ContextState {
    imported = new Set();
    classes = new Set();
    variables = new Set();
    properties = new Set();
    functions = new Set();
}

class FileState {
    primitiveStream = null;
    contexts = [];
    blocksQueue = [];  // Start blocks push to here. End blocks pop and match.
    blocksStart = [];
    
    lines;
    
    tokens = [];  // Only Tokens
    allTokens = [];  // Mixture of Tokens and PrimitiveTokens that reconstruct the original string.
    _tokensRemoved = 0;

    constructor(primitive_stream) {
        this.primitiveStream = primitive_stream;
        this.allTokens = this.primitiveStream.tokens.slice();
        this.lines = primitive_stream.lines;
        
        this.PushContext();
    }
    
    GetLines() {
        let lines = [];
        let line = [];
        for (let token of this.allTokens) {
            line.push(token);
            if (token.content === "\n") {
                lines.push(line);
                line = [];
            }
        }
        if (line.length !== 0)
            lines.push(line);
        return lines;
    }
    
    AddTokens(tokens) {
        for (let token of tokens) {
            this.tokens.push(token);
            
            token.fileState = this;
            let offset_index = token.start - this._tokensRemoved;
            token.index = offset_index;
            this.allTokens.splice(offset_index, token.length, token);
            this._tokensRemoved += token.length - 1;
        }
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

export {GlobalContext, FileState};