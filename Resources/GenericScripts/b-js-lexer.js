class BJSLexer extends HTMLElement {
    constructor() {
        super();
        let t = new NoContext();
        let str = "let furry = 'gay homo'";
        console.log("Parsing:" + str);
        t.GetTokens(str, 0);
        let flat = t.FlattenTokens();
        let l = [];
        for (let token of flat) {
            l.push([token.content, token.constructor.name]);
        }
        console.log(l);
    }
}
customElements.define("b-js-lexer", BJSLexer);

class Tokenizer {
    content;
    startIndex;
    lastIndex;
    regex;
    color;
    tokenStack;
    containedTokens = [];
    
    constructor() {
        
    }
    
    // If I use statics instead of instances this will be a bit more performant. Oh well!
    GetTokens(str, startIndex) {
        this.startIndex = startIndex;
        // Check regex to ensure this token is valid.
        this.regex.lastIndex = startIndex;
        let match = this.regex.exec(str);
        if (match === null) {
            return false;
        }
        this.content = match[0];
        this.lastIndex = this.startIndex + this.content.length;
        
        // If a token stack exists, try to find an item in this list.
        if (this.tokenStack === undefined) {
            return true;
        }
        return this.GetChildTokens(str, this.lastIndex);
    }
    
    GetChildTokens(str, startIndex) {
        this.lastIndex = startIndex;
        // This is for instead of while because I want to put a hard limit on how many times a token can be matched.
        for (let i = 0; i < 200; i++) {
            let matched = false;
            let terminal = true;
            for (let tokenizer of this.tokenStack) {
                let t = new tokenizer[0]();
                terminal = tokenizer[1];
                if (t.GetTokens(str, this.lastIndex)) {
                    this.containedTokens.push(t);
                    matched = true;
                    this.lastIndex = t.lastIndex;
                    // Currently, we require a terminal match for a tokenizer to be considered matched.
                    if (terminal)
                        return true;
                    break;
                }
            }
            if (!matched)
                return false;
        }

        console.error("Reached iteration limit when fetching tokens. On:", this);
        return false;
    }
    
    // Flattens the tokens out into an ordered list.
    FlattenTokens() {
        let list = [this];
        for (let ct of this.containedTokens) {
            list = list.concat(ct.FlattenTokens());
        }
        return list
    }
}

class NoContext extends Tokenizer {
    // The token stack is all the tokens we'll try to match.
    // They're in an array, where the first is the tokenizer, the second is whether it is terminal.
    tokenStack = [
        [Comment, false],
        [ClassDeclaration, false],
        [Keyword, false],
        [Variable, false],
        [String, false],
        [Number, false],
        [Whitespace, false],
        [Unrecognized, false],
    ]
    
    GetTokens(str, startIndex) {
        // Special case, this class doesn't need a terminal match to work.
        this.lastIndex = 0;
        this.GetChildTokens(str, startIndex);
        return true;
    }

    // Flattens the tokens out into an ordered list.
    FlattenTokens() {
        let list = [];
        for (let ct of this.containedTokens) {
            let ret = ct.FlattenTokens();
            list = list.concat(ret);
        }
        return list
    }
}

class Comment extends Tokenizer {
    regex = /\/\/.+/y;
}

class ClassDeclaration extends Tokenizer {
    regex = /class /y;
    tokenStack = [
        [ClassName, true],
    ]
}

class Keyword extends Tokenizer {
    // any keyword that doesn't force a specific context
    // well i mean a lot of them do but i don't account for it
    regex = /extends|static|return|get|set|constructor|super|this|if|else/;
}

class ClassName extends Tokenizer {
    regex = /([\w\d]+)/y;
}

class VariableDeclaration extends Tokenizer {
    regex = /(var|let|const) /y;
}

class Variable extends Tokenizer {
    regex = /([\w\d]+)/y;
}

class String extends Tokenizer {
    regex = /(['"]).+?(['"])/y
}

class Number extends Tokenizer {
    regex = /(\d+(\.\d+)?)/
}

class Whitespace extends Tokenizer {
    regex = /\s+/y;
}

class Unrecognized extends Tokenizer {
    regex = /./y;
}

new BJSLexer();