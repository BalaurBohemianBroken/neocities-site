import { RequestText } from "/Resources/GenericScripts/requests.js";

// these are kinda gross, but i've structured it like this so i can chain token declarations in a way akin to functional languages
// stack(
//   Tokenizer,
//   chain(
//     Tokenizer,
//     Tokenizer
//   )
// )
// i'm sorta hijacking javascript's syntax to be nicer to work with, instead of needing new() declarations

class Token {
    static colors = {
        "green": "#090",
        "blue": "#5959ff",
        "light blue": "#689ac7",
        "orange": "#a9682f",
        "pink": "#ee9cff",
        "white": "#ccc",
    }

    content;
    color = Token.colors["white"];
    lastIndex;
    
    constructor(content, lastIndex, color, type) {
        this.content = content;
        this.color = color;
        this.lastIndex = lastIndex;
        this.type = type;
    }

    GetColoredString() {
        return `<span style="color: ${this.color}">${this.content}</span>`;
    }
}

class Tokenizer {
    static tokenChildLimit = 5000;
    
    tokenOperator;
    
    isTerminal = false;
    isOptional = false;
    lastIndex;
    
    GetTokens(str, start_index) {
        console.trace("not implemented");
        return null;
    }
    
    // added so i can do chained called like let val = new t().terminal()
    terminal() {
        this.isTerminal = true;
        return this;
    }
    
    optional() {
        this.isOptional = true;
        return this;
    }
}

class TokenEater extends Tokenizer {
    // can't think of a better name atm
    regex;
    color;
    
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

        return [new Token(match[0], this.lastIndex, this.color, this.constructor.name)];
    }
}

class TokenOperator extends Tokenizer {
    tokenizers = [];
    
    constructor() {
        super();
        this.tokenizers = Array.from(arguments);
    }
}

class TokenStack extends TokenOperator {
    // A token stack requires a terminal match to return the stack.
    
    GetTokens(string, start_index) {
        let tokens = [];
        this.lastIndex = start_index;
        for (let i = 0; i < Tokenizer.tokenChildLimit; i++) {
            let got_match = false;
            for (let tokenizer of this.tokenizers) {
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
        for (let token of this.tokenizers) {
            if (token.GetTokens(string, this.lastIndex)) {
                this.lastIndex = token.lastIndex;
                this.containedTokens.push(token);
                if (token.isTerminal)
                    return true;
                continue;
            }
            else if (token.isOptional) {
                continue;
            }
            return false;
        }
        return true;
    }
}


class GlobalContext extends TokenEater {
    // The token stack is all the tokens we'll try to match.
    // They're in an array, where the first is the tokenizer, additional are tags. recognized tags:
    // "terminal"
    tokenOperator = new TokenStack(
        new Comment(),
        // new FunctionDeclaration(),
        new ClassDeclaration(),
        new VariableDeclaration(),
        new Keyword(),
        new Digit(),
        new StringToken(),
        new Variable(),
        new Whitespace(),
        new VariousUnregisteredCharacters(),
        new Unrecognized(),
        new EndOfFile().terminal(),
    );
}

class Comment extends TokenEater {
    regex = /\/\/.*/y;
    color = Token.colors["green"];
}

class ClassDeclaration extends TokenEater {
    regex = /class(?=\W)/y;
    color = Token.colors["blue"];
    tokenOperator = new TokenStack(
        new ClassName(),
    )
}

class Keyword extends TokenEater {
    color = Token.colors["blue"];
    // any keyword that doesn't force a specific context
    // well i mean a lot of them do but i don't account for it
    regex = /(true|import|from|continue|break|false|undefined|null|extends|static|return|get|set|constructor|super|this|if|else|for|while|export|new|fetch|then|catch)(?=[\W])/y;
}

class ClassName extends TokenEater {
    color = Token.colors["pink"];
    regex = /([\w\d]+)/y;
}

// class FunctionDeclaration extends TokenEater {
//     color = Token.colors["blue"];
//     regex = /function/y;
//     tokenOperator = [
//         [FunctionName, true],
//         [FunctionArguments, true],
//         [Whitespace, false]
//     ]
// }
//
// class FunctionName extends TokenEater {
//     color = Token.colors["green"];
//     regex = /([a-zA-Z]\w*)/y
//     tokenOperator = [
//         [FunctionArguments, true],
//         [Whitespace, false]
//     ]
// }

// class FunctionArguments extends TokenEater {
//     // PERF: would be much better as a stream reader
//     GetTokens(str, startIndex) {
//         this.startIndex = startIndex;
//         this.lastIndex = startIndex;
//         // Count opening vs closing brackets, till equal
//         let c = str.substring(this.lastIndex, this.lastIndex + 1);
//         if (c !== "(")
//             return false;
//        
//         this.content = "";
//         this.content += c;
//         this.lastIndex = this.lastIndex + 1;
//         let count = 1;
//         while (count >= 1) {
//             c = str.substring(this.lastIndex, this.lastIndex + 1);
//             switch (c) {
//                 case ")":
//                     count -= 1;
//                     break;
//                 case "(":
//                     count += 1;
//                     break;
//                 case "\n":
//                     return false;
//             }
//            
//             this.lastIndex += 1;
//             this.content += c;
//         }
//         return true;
//     }
// }

class VariableDeclaration extends TokenEater {
    color = Token.colors["blue"];
    regex = /(var|let|const)(?=\W)/y;
}

class Variable extends TokenEater {
    color = Token.colors["light blue"];
    regex = /([\w\d]+)/y;
}

class StringToken extends TokenEater {
    color = Token.colors["orange"];
    regex = /(['"]).+?(['"])/y
}

class Digit extends TokenEater {
    color = Token.colors["blue"];
    regex = /(\d+(\.\d+)?)/y
}

class Whitespace extends TokenEater {
    regex = /\s+/y;

    GetColoredString() {
        return `${this.content}`;
    }
}

class VariousUnregisteredCharacters extends TokenEater {
    regex = /[{}()\[\]<>=\-+/*:;!.,]/y
}

class Unrecognized extends TokenEater {
    color = "#F00";
    regex = /./y;
}

class EndOfFile extends TokenEater {
    GetTokens(str, start_index) {
        if (start_index === str.length)
            return [];
        return null;
    }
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
        let context = new GlobalContext();
        let tokens = context.GetTokens(text, 0);
        
        text = "";
        for (let token of tokens) {
            text += token.GetColoredString();
        }
        let container = document.createElement("pre");
        container.innerHTML = text;
        this.appendChild(container);
    }
}
customElements.define("b-js-lexer", BJSLexer);