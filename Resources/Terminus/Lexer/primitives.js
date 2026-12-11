import {AddCSS, EscapeHTML} from "/Resources/GenericScripts/helpers.js";

let cssText = `
.PrimitiveToken {
    /* these match the names in primitiveTokenTypes */
    &.unrecognized {
        color: red;
    }
    &.notype {
        color: #888;
    }
    &.comment {
        color: green;
    }
    &.string, &.literal {
        color: #a9761b;
    }
    &.number {
        color: #4453cd;
    }
    &.name {
        color: #2795a0;
    }
    &.regex {
        color: #c37bd2;
    }
    &.symbol {
        color: #888;
    }
    &.keyword {
        color: #4453cd;
    }
    &.keywordvar {
        color: #C037AB;
    }
}
`;
AddCSS(cssText);

// pretty much just for reference
const PrimitiveTokenTypes = new Set([
    "unrecognized",
    "comment",
    "whitespace",
    "string",
    "literal",
    "keyword",
    "keywordvar",
    "number",
    "name",
    "regex",
    "symbol",
]);

export function CreateTokenStream(javascript, token_limit = 10000) {
    PrimitiveToken.globalIndex = 0;
    PrimitiveToken.globalLine = 0;
    let tokenizerStack = [
        PrimitiveComment,
        PrimitiveWhitespace,

        PrimitiveString,
        PrimitiveLiteral,
        PrimitiveKeywordVariable,
        PrimitiveKeyword,
        PrimitiveNumber,
        PrimitiveName,
        PrimitiveRegex,

        PrimitiveSymbol,
        PrimitiveUnrecognized,
    ]
    
    let loop_number = 0;
    let index = 0;
    let length = javascript.length;
    let token_list = [];

    while (index < length && loop_number++ < token_limit) {
        // could improve this by making things static but ehh
        let got_token = false;
        for (let tokenizer of tokenizerStack) {
            let t = new tokenizer();
            let token = t.TryGetToken(javascript, index);
            if (!token)
                continue;
            got_token = true;
            token_list.push(token);
            break;
        }
        if (!got_token) {
            console.error("Failed to get token at index: " + index);
            index += 1;
        }
        else {
            index = token_list[token_list.length - 1].endPos;
        }
    }
    if (loop_number >= token_limit)
        console.trace("Hit token limit!");
    
    return new PrimitiveTokenStream(token_list);
}

class PrimitiveToken {
    // Key rules about a primitive token:
    // Combining all tokens will recreate the original file exactly.
    // Primitives can never contain other primitives.
    //   - When it comes to things like strings with variables, they can be further broken down by more complex token types.

    static globalIndex = 0;  // bad form but oh well
    static globalLine = 0;
    index;  // PrimitiveToken in PrimitiveTokenStream.
    content;  // The token without any whitespace.
    type;  // Which primitive this is.

    startPos;
    endPos;
    startLine;
    endLine;

    constructor(content, type, start, end) {
        this.index = PrimitiveToken.globalIndex++;
        this.content = content;
        this.type = type;
        this.startPos = start;
        this.endPos = end;
        this.startLine = PrimitiveToken.globalLine;
        PrimitiveToken.globalLine += content.split("\n").length - 1;
        this.endLine = PrimitiveToken.globalLine;
    }

    GetColoredString() {
        return `<span class="PrimitiveToken ${this.type}">${EscapeHTML(this.content)}</span>`;
    }
}

class PrimitiveTokenStream {
    tokens;
    seek;
    lines;
    
    get isExhausted() {
        return this.seek >= this.tokens.length;
    }
    
    constructor(tokens) {
        this.seek = 0;
        this.tokens = tokens;
        this.lines = tokens[tokens.length - 1].endLine + 1;
    }
    
    Peek(count= 1, offset= 0, filter = true) {
        return this._Next(count, offset, false, filter);
    }
    
    Eat(count= 1, filter = true) {
        return this._Next(count, 0, true, filter);
    }
    
    _Next(count= 1, offset = 0, eat = false, filter = true) {
        if (offset !== 0 && eat) {
            // it breaks the rules of how this should be parsed
            // if you just want to skip a bunch of stuff, eat the tokens you don't care about
            console.trace("don't use eat and offset together!!!!!!");
        }
        let temp_index = this.seek;
        let found_tokens = Array(count).fill(undefined);
        let found_count = -offset;
        while (found_count < count && temp_index < this.tokens.length) {
            let token = this.tokens[temp_index];
            if (!filter || (token.type !== "whitespace" && token.type !== "comment")) {
                if (found_count >= 0)
                    found_tokens[found_count] = token;
                found_count++;
            }
            
            temp_index++;
        }
        
        if (eat)
            this.seek = temp_index;
        if (count === 1)
            return found_tokens[0];
        return found_tokens;
    }
}

class PrimitiveTokenizer {
    type;
    regex;

    TryGetToken(str, index) {
        return this.CheckPattern(str, index, this.regex);
    }

    CheckPattern(str, index, pattern) {
        pattern.lastIndex = index;
        let match = pattern.exec(str);
        if (match) {
            return new PrimitiveToken(match[0], this.type, index, index + match[0].length);
        }
        return null;
    }
}

class PrimitiveComment extends PrimitiveTokenizer {
    type = "comment";
    line = /\/\/[^\n\r]*/y;
    block = /\/\*.*?\*\//ys;

    TryGetToken(str, index) {
        let match = this.CheckPattern(str, index, this.line);
        if (match !== null)
            return match;
        return this.CheckPattern(str, index, this.block);
    }
}

class PrimitiveWhitespace extends PrimitiveTokenizer {
    type = "whitespace";
    regex = /[ \t]+/y;
}

class PrimitiveString extends PrimitiveTokenizer {
    type = "string";
    speech = /"(?:[^"\\\n]|\\.)*"/y
    quote = /'(?:[^'\\\n]|\\.)*'/y

    TryGetToken(str, index) {
        let match = this.CheckPattern(str, index, this.speech);
        if (match)
            return match;
        return this.CheckPattern(str, index, this.quote);
    }
}

class PrimitiveLiteral extends PrimitiveTokenizer {
    type = "literal";
    regex = /`(?:[^`\\]|\\.)*`/y;
}

class PrimitiveKeyword extends PrimitiveTokenizer {
    type = "keyword";
    // yoinked from w3
    // some of these have been moved into primitivekeywordvariable
    regex = /(abstract|arguments|async|await|boolean|break|byte|case|catch|char|class|const|continue|debugger|default|delete|do|double|else|enum|eval|export|extends|final|finally|float|for|function|goto|if|implements|import|in|instanceof|int|interface|let|long|native|new|package|private|protected|public|return|short|static|super|switch|synchronized|throw|throws|transient|try|typeof|using|var|void|volatile|while|with|yield|get|set)(?=\W)/y;
}

class PrimitiveKeywordVariable extends PrimitiveTokenizer {
    type = "keywordvar";
    regex = /(true|false|this|null|undefined)(?=\W)/y;
}

class PrimitiveNumber extends PrimitiveTokenizer {
    type = "number";
    regex = /-?[0-9]+(\.[0-9]+)?/y;  // I think technically negative can be defined with whitepsace, but i don't do that.
}

class PrimitiveName extends PrimitiveTokenizer {
    type = "name";
    regex = /[a-zA-Z][a-zA-Z0-9_]*/y;
}

class PrimitiveSymbol extends PrimitiveTokenizer {
    type = "symbol";
    regex = /(===|==|!==|>=|<=|>|<|\+=|-=|\/=|\*\*=|\*=|%=)|[\n<>,./?;:'"\\|\[{\]}`~!@#$%^&*()\-_=+]/y;
}

class PrimitiveRegex extends PrimitiveTokenizer {
    type = "regex";
    // From: https://stackoverflow.com/a/17843773
    // Good heavens.
    regex = /\/((?![*+?])(?:[^\r\n\[/\\]|\\.|\[(?:[^\r\n\]\\]|\\.)*])+)\/[a-z]*/y;
}

class PrimitiveUnrecognized extends PrimitiveTokenizer {
    type = "unrecognized";
    regex = /./y;
}