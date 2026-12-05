import { RequestText } from "/Resources/GenericScripts/requests.js";

class Tokenizer {
    static colors = {
        "green": "#090",
        "blue": "#5959ff",
        "light blue": "#689ac7",
        "orange": "#a9682f",
        "pink": "#ee9cff",
        "white": "#ccc",
    }
    static tokenChildLimit = 5000;
    
    content;
    startIndex;
    lastIndex;
    regex;
    color = Tokenizer.colors["white"];
    tokenStack;
    containedTokens = [];
    
    constructor() {
        
    }
    
    // PERF: If I use statics instead of instances this will be a bit more performant. Oh well!
    GetTokens(str, startIndex) {
        if (!this.regex.sticky) {
            console.error("Regex is not sticky, it will destroy everything!", this.regex, this);
            return false;
        }
        this.startIndex = startIndex;
        // Check regex to ensure this token is valid.
        this.regex.lastIndex = startIndex;
        let match = this.regex.exec(str);
        if (match === null) {
            return false;
        }
        this.content = match[0];
        this.lastIndex = this.startIndex + this.content.length;
        return this.GetChildTokens(str, this.lastIndex);
    }
    
    GetChildTokens(str, startIndex) {
        // No children to get
        if (this.tokenStack === undefined) {
            return true;
        }
        
        this.lastIndex = startIndex;
        // This is for instead of while because I want to put a hard limit on how many times a token can be matched.
        for (let i = 0; i < Tokenizer.tokenChildLimit; i++) {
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
    
    GetColoredString() {
        return `<span style="color: ${this.color}">${this.content}</span>`;
    }
}

class NoContext extends Tokenizer {
    // The token stack is all the tokens we'll try to match.
    // They're in an array, where the first is the tokenizer, the second is whether it is terminal.
    tokenStack = [
        [Comment, false],
        [FunctionDeclaration, false],
        [ClassDeclaration, false],
        [VariableDeclaration, false],
        [Keyword, false],
        [Number, false],
        [String, false],
        [Variable, false],
        [Whitespace, false],
        [VariousUnregisteredCharacters, false],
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
    color = Tokenizer.colors["green"];
}

class ClassDeclaration extends Tokenizer {
    regex = /class /y;
    color = Tokenizer.colors["blue"];
    tokenStack = [
        [ClassName, true],
    ]
}

class Keyword extends Tokenizer {
    color = Tokenizer.colors["blue"];
    // any keyword that doesn't force a specific context
    // well i mean a lot of them do but i don't account for it
    regex = /(true|import|from|continue|break|false|undefined|null|extends|static|return|get|set|constructor|super|this|if|else|for|while|export|new|fetch|then|catch)(?=[\W\D])/y;
}

class ClassName extends Tokenizer {
    color = Tokenizer.colors["pink"];
    regex = /([\w\d]+)/y;
}

class FunctionDeclaration extends Tokenizer {
    color = Tokenizer.colors["blue"];
    regex = /function/y;
    tokenStack = [
        [FunctionName, true],
        [FunctionArguments, true],
        [Whitespace, false]
    ]
}

class FunctionName extends Tokenizer {
    color = Tokenizer.colors["green"];
    regex = /([\w\d]+)/y
    tokenStack = [
        [FunctionArguments, true],
        [Whitespace, false]
    ]
}

class FunctionArguments extends Tokenizer {
    // PERF: would be much better as a stream reader
    GetTokens(str, startIndex) {
        this.startIndex = startIndex;
        this.lastIndex = startIndex;
        // Count opening vs closing brackets, till equal
        let c = str.substring(this.lastIndex, this.lastIndex + 1);
        if (c !== "(")
            return false;
        
        this.content = "";
        this.content += c;
        this.lastIndex = this.lastIndex + 1;
        let count = 1;
        while (count >= 1) {
            c = str.substring(this.lastIndex, this.lastIndex + 1);
            switch (c) {
                case ")":
                    count -= 1;
                    break;
                case "(":
                    count += 1;
                    break;
                case "\n":
                    return false;
            }
            
            this.lastIndex += 1;
            this.content += c;
        }
        return true;
    }
}

class VariableDeclaration extends Tokenizer {
    color = Tokenizer.colors["blue"];
    regex = /(var|let|const) /y;
}

class Variable extends Tokenizer {
    color = Tokenizer.colors["light blue"];
    regex = /([\w\d]+)/y;
}

class String extends Tokenizer {
    color = Tokenizer.colors["orange"];
    regex = /(['"]).+?(['"])/y
}

class Number extends Tokenizer {
    color = Tokenizer.colors["blue"];
    regex = /(\d+(\.\d+)?)/y
}

class Whitespace extends Tokenizer {
    regex = /\s+/y;

    GetColoredString() {
        return `${this.content}`;
    }
}

class VariousUnregisteredCharacters extends Tokenizer {
    regex = /[{}()\[\]<>=\-+/*:;!.,]/y
}

class Unrecognized extends Tokenizer {
    color = "#F00";
    regex = /./y;
}

class BJSLexer extends HTMLElement {
    static observedAttributes = ["src"];

    constructor() {
        super();
        RequestText(this.getAttribute("src"), this.ParseJS.bind(this))
    }
    
    attributeChangedCallback(name, oldValue, newValue) {
        RequestText(newValue, this.ParseJS.bind(this))
    }
    
    ParseJS(text) {
        this.innerHTML = "";
        console.log("Parsing:" + text);
        let context = new NoContext();
        context.GetTokens(text, 0);
        let flat = context.FlattenTokens();
        text = "";
        for (let token of flat) {
            text += token.GetColoredString();
        }
        let container = document.createElement("pre");
        container.innerHTML = text;
        this.appendChild(container);
    }
}
customElements.define("b-js-lexer", BJSLexer);