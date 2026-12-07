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

class PrimitiveToken {
    // Key rules about a primitive token:
    // Combining all tokens will recreate the original file exactly.
    // Primitives can never contain other primitives.
    //   - When it comes to things like strings with variables, they can be further broken down by more complex token types.
    static types = {
        unrecognized: 0,  // uh oh
        comment: 1,
        whitespace: 2,
        string: 3,
        number: 4,
        name: 5,  // Mostly variables, a few keywords, like false, that represent a value.
        symbol: 6,  // NOTE: \n is a symbol. This is because javascript allows you to omit ;.
    }
    
    static typeColor = [
        "red",
        "green",
        "white",
        "orange",
        "blue",
        "yellow",
        "purple",
    ]
    
    static globalIndex = 0;  // bad form but oh well
    index;  // PrimitiveToken in master array.
    content;  // The token without any whitespace.
    type;  // Which primitive this is.
    subtype;  // Type from the relevant Primitive class.
    
    color;
    
    constructor(content, type, subtype) {
        this.index = PrimitiveToken.globalIndex++;
        this.content = content;
        this.type = type;
        this.subtype = subtype;
        
        this.color = PrimitiveToken.typeColor[this.type];
    }
    
    GetColoredString() {
        return `<span style="color: ${this.color}">${this.content}</span>`;
    }
    
    static CreatePrimitiveTokens(javascript) {
        let tokenizerStack = [
            PrimitiveComment,
            PrimitiveWhitespace,
            PrimitiveString,
            PrimitiveNumber,
            PrimitiveName,
            PrimitiveSymbol,
            PrimitiveUnrecognized,
        ]
        let token_limit = 10000;
        let loop_number = 0;
        let index = 0;
        let length = javascript.length;
        let token_list = [];

        while (index < length && loop_number++ < token_limit) {
            // could improve this by making things static but ehh
            for (let tokenizer of tokenizerStack) {
                let t = new tokenizer();
                let token = t.TryGetToken(javascript, index);
                if (!token)
                    continue;
                index += token.content.length;
                token_list.push(token);
                break;
            }
        }
        console.trace("Hit token limit!");

        return token_list;
    }
}

class PrimitiveTokenizer {
    type;
    regex;

    TryGetToken(str, index) {
        return this.CheckPattern(str, index, this.regex);
    }
    
    CheckPattern(str, index, pattern, subtype = -1) {
        pattern.lastIndex = index;
        let match = pattern.exec(str);
        if (match) {
            return new PrimitiveToken(match[0], this.type, subtype);
        }
        return null;
    }
}

class PrimitiveComment extends PrimitiveTokenizer {
    static types = {
        line: 0,
        block: 1,
    }
    type = PrimitiveToken.types.comment;
    line = /\/\/[^\n\r]*/y;
    block = /\/\*.*?\*\//ys;
    
    TryGetToken(str, index) {
        let match = this.CheckPattern(str, index, this.line, PrimitiveComment.types.line);
        if (match !== null)
            return match;
        return this.CheckPattern(str, index, this.block, PrimitiveComment.types.block);
    }
}

class PrimitiveWhitespace extends PrimitiveTokenizer {
    type = PrimitiveToken.types.whitespace;
    regex = /[ \t]+/y;
}

class PrimitiveString extends PrimitiveTokenizer {
    static types = {
        normal: 0,
        literal: 1,
    }
    type = PrimitiveToken.types.string;
    speech = /"(?:[^"\\\n]|\\.)*"/y
    quote = /'(?:[^'\\\n]|\\.)*'/y
    literal = /`(?:[^`\\\n]|\\.)*`/y
    
    TryGetToken(str, index) {
        this.speech.lastIndex = index;
        let match = this.speech.exec(str);
        if (match) {
            return new PrimitiveToken(match[0], this.type, PrimitiveString.types.normal);
        }
        
        this.quote.lastIndex = index;
        match = this.quote.exec(str);
        if (match) {
            return new PrimitiveToken(match[0], this.type, PrimitiveString.types.normal);
        }

        this.literal.lastIndex = index;
        match = this.literal.exec(str);
        if (match) {
            return new PrimitiveToken(match[0], this.type, PrimitiveString.types.literal);
        }
        
        return null;
    }
}

class PrimitiveNumber extends PrimitiveTokenizer {
    type = PrimitiveToken.types.number;
    regex = /-?[0-9]+(\.[0-9]+)?/y;  // I think technically negative can be defined with whitepsace, but i don't do that.
}

class PrimitiveName extends PrimitiveTokenizer {
    type = PrimitiveToken.types.name;
    regex = /[a-zA-Z][a-zA-Z0-9_]*/y;
}

class PrimitiveSymbol extends PrimitiveTokenizer {
    type = PrimitiveToken.types.symbol;
    regex = /[\n<>,./?;:'"\\|\[{\]}`~!@#$%^&*()\-_=+]/y;
}

class PrimitiveUnrecognized extends PrimitiveTokenizer {
    type = PrimitiveToken.types.unrecognized;
    regex = /./y;
}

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

    content;
    color = Token.colors.white;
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

// class Tokenizer {
//     static tokenChildLimit = 5000;
//    
//     tokenOperator;
//    
//     isTerminal = false;
//     isOptional = false;
//     lastIndex;
//    
//     GetTokens(str, start_index) {
//         console.trace("not implemented");
//         return null;
//     }
// }
//
// class TokenEater extends Tokenizer {
//     static genericRegex = {
//         variable: /([a-zA-Z]\w*)(?=\W)/y,
//     }
//     // can't think of a better name atm
//     regex;
//     color = Token.colors.white;
//    
//     constructor(){
//         super();
//     }
//    
//     GetTokens(str, start_index) {
//         let tokens = [];
//         this.lastIndex = start_index;
//         if (this.regex !== undefined) {
//             tokens = this.GetMyToken(str, this.lastIndex);
//             if (tokens === null && !this.isOptional) {
//                 return null;
//             }
//             if (tokens !== null) {
//                 this.lastIndex = tokens[tokens.length - 1].lastIndex;
//             }
//         }
//        
//         if (this.tokenOperator !== undefined) {
//             let op = this.tokenOperator.GetTokens(str, this.lastIndex);
//             if (op === null && !this.tokenOperator.isOptional) {
//                 return null;
//             }
//             else if (op !== null) {
//                 tokens = tokens.concat(op);
//                 this.lastIndex = tokens[tokens.length - 1].lastIndex;
//             }
//         }
//        
//         return tokens;
//     }
//    
//     GetMyToken(str, start_index) {
//         if (!this.regex.sticky) {
//             console.error("Regex is not sticky, it will destroy everything!", this.regex, this);
//             return null;
//         }
//         // Check regex to ensure this token is valid.
//         this.regex.lastIndex = start_index;
//         let match = this.regex.exec(str);
//         if (match === null) {
//             return null;
//         }
//         this.lastIndex = start_index + match[0].length;
//        
//         let t = new Token(match[0], this.lastIndex, this.color, this.constructor.name);
//         return [t];
//     }
//    
//     color_override(new_color) {
//         this.color = new_color;
//         return this;
//     }
// }
//
// class TokenOperator extends Tokenizer {
//     tokenizers = [];
//    
//     constructor() {
//         super();
//         this.tokenizers = Array.from(arguments);
//     }
//    
//     GetTokenizer(index) {
//         let tokenizer = this.tokenizers[index];
//         if (tokenizer instanceof TokenOperator)
//             return tokenizer;
//
//         if (!Array.isArray(tokenizer)) {
//             return new tokenizer();
//         }
//
//         let t = new tokenizer[0]();
//         for (let i = 1; i < tokenizer.length; i++) {
//             switch (tokenizer[i]) {
//                 case "optional":
//                     t.isOptional = true;
//                     break;
//                 case "terminal":
//                     t.isTerminal = true;
//                     break;
//             }
//         }
//         return t;
//     }
// }
//
// class TokenStack extends TokenOperator {
//     // A token stack requires a terminal match to return the stack.
//    
//     GetTokens(string, start_index) {
//         let tokens = [];
//         this.lastIndex = start_index;
//         for (let i = 0; i < Tokenizer.tokenChildLimit; i++) {
//             let got_match = false;
//             for (let j = 0; j < this.tokenizers.length; j++) {
//                 let tokenizer = this.GetTokenizer(j);
//                 let found_tokens = tokenizer.GetTokens(string, this.lastIndex);
//                 if (found_tokens !== null) {
//                     this.lastIndex = tokenizer.lastIndex;
//                     tokens = tokens.concat(found_tokens);
//                     if (tokenizer.isTerminal) {
//                         return tokens;
//                     }
//                     // Restart loop
//                     got_match = true;
//                     break;
//                 }
//             }
//            
//             if (!got_match) {
//                 return null;
//             }
//         }
//         return null;
//     }
// }
//
// class TokenChain extends TokenOperator {
//     // Returns true if it completes the chain, or if it matches a terminal token
//    
//     GetTokens(string, start_index) {
//         this.lastIndex = start_index;
//         let tokens = [];
//         for (let i = 0; i < this.tokenizers.length; i++) {
//             let tokenizer = this.GetTokenizer(i);
//             let found_tokens = tokenizer.GetTokens(string, this.lastIndex);
//             if (found_tokens !== null) {
//                 this.lastIndex = tokenizer.lastIndex;
//                 tokens = tokens.concat(found_tokens);
//                 if (tokenizer.isTerminal) {
//                     return tokens;
//                 }
//                 continue;
//             }
//             if (tokenizer.isOptional) {
//                 continue;
//             }
//             return null;
//         }
//         return tokens;
//     }
// }
//
//
// class GlobalContext extends TokenEater {
//     // The token stack is all the tokens we'll try to match.
//     // They're in an array, where the first is the tokenizer, additional are tags. recognized tags:
//     // "terminal"
//     tokenOperator = new TokenStack(
//         Comment,
//         // new FunctionDeclaration(),
//         ClassDeclaration,
//         // new FunctionCall(),
//         Keyword,
//         Digit,
//         StringToken,
//         Variable,
//         Whitespace,
//         VariousUnregisteredCharacters,
//         Unrecognized,
//         [EndOfFile, "terminal"],
//     );
// }
//
// class Comment extends TokenEater {
//     regex = /\/\/.*/y;
//     color = Token.colors.green;
// }
//
// class Keyword extends TokenEater {
//     color = Token.colors.blue;
//     // any keyword that doesn't force a specific context
//     // well i mean a lot of them do but i don't account for it
//     regex = /(true|import|from|continue|break|false|undefined|null|extends|static|return|get|set|constructor|super|this|if|else|for|while|export|new|fetch|then|catch)(?=\W)/y;
// }
//
// class ClassDeclaration extends TokenEater {
//     regex = /class(?=\W)/y;
//     color = Token.colors.blue;
//     tokenOperator = new TokenChain(
//         Whitespace,
//         ClassName,
//         Whitespace,
//         [ClassExtends, "optional"],
//         BlockStart,
//     )
// }
//
// class ClassExtends extends TokenEater {
//     regex = /extends(?=\W)/y;
//     color = Token.colors.blue;
//     tokenOperator = new TokenChain(
//         Whitespace,
//         ClassName,
//         Whitespace,
//     )
// }
//
// class BlockStart extends TokenEater {
//     regex = /{/y;
// }
//
// class ClassName extends TokenEater {
//     color = Token.colors.pink;
//     regex = TokenEater.genericRegex.variable;
// }
//
// // class FunctionDeclaration extends TokenEater {
// //     color = Token.colors["blue"];
// //     regex = /function/y;
// //     tokenOperator = [
// //         [FunctionName, true],
// //         [FunctionArguments, true],
// //         [Whitespace, false]
// //     ]
// // }
// //
// // class FunctionName extends TokenEater {
// //     color = Token.colors["green"];
// //     regex = /([a-zA-Z]\w*)/y
// //     tokenOperator = [
// //         [FunctionArguments, true],
// //         [Whitespace, false]
// //     ]
// // }
//
// // class FunctionArguments extends TokenEater {
// //     // PERF: would be much better as a stream reader
// //     GetTokens(str, startIndex) {
// //         this.startIndex = startIndex;
// //         this.lastIndex = startIndex;
// //         // Count opening vs closing brackets, till equal
// //         let c = str.substring(this.lastIndex, this.lastIndex + 1);
// //         if (c !== "(")
// //             return false;
// //        
// //         this.content = "";
// //         this.content += c;
// //         this.lastIndex = this.lastIndex + 1;
// //         let count = 1;
// //         while (count >= 1) {
// //             c = str.substring(this.lastIndex, this.lastIndex + 1);
// //             switch (c) {
// //                 case ")":
// //                     count -= 1;
// //                     break;
// //                 case "(":
// //                     count += 1;
// //                     break;
// //                 case "\n":
// //                     return false;
// //             }
// //            
// //             this.lastIndex += 1;
// //             this.content += c;
// //         }
// //         return true;
// //     }
// // }
//
// class FunctionName extends TokenEater {
//     color = Token.colors.green;
//     regex = TokenEater.genericRegex.variable;
// }
//
// class FunctionCall extends TokenEater {
//     color = Token.colors.green;
//     tokenOperator = new TokenChain(
//         FunctionName,
//         [Whitespace, "optional"],
//         Bracket,
//     )
// }
//
// class Bracket extends TokenEater {
//     tokenOperator = new TokenChain(
//         BracketOpen,
//         [Whitespace, "optional"],
//         new TokenStack(
//             // new Bracket(),
//             Variable,
//             Whitespace,
//             [BracketClose, "terminal"],
//         ),
//     )
// }
//
// class BracketSeparator extends TokenEater {
//     regex = /,/y;
//     color = Token.colors.blue;
// }
//
// class BracketOpen extends TokenEater {
//     regex = /\(/y
//     color = Token.colors.blue;
// }
//
// class BracketClose extends TokenEater {
//     regex = /\)/y
//     color = Token.colors.blue;
// }
//
// class Variable extends TokenEater {
//     color = Token.colors.purple;
//     regex = /([a-zA-Z]\w*)(?=\W)/y;
//     tokenOperator = new TokenStack(
//         [VariableAccessor, "terminal"],
//         [Whitespace, "terminal"],
//         [CommandEnd, "terminal"],
//     )
// }
//
// class CommandEnd extends TokenEater {
//     regex = /[\n;]/y
// }
//
// class VariableAccessor extends TokenEater {
//     color = Token.colors.white;
//     regex = /\./y;
//     tokenOperator = new TokenChain(
//         Variable,
//     )
// }
//
// class StringToken extends TokenEater {
//     color = Token.colors.orange;
//     regex = /(['"`]).+?(\1)/ym
// }
//
// class Digit extends TokenEater {
//     color = Token.colors.blue;
//     regex = /(\d+(\.\d+)?)/y
// }
//
// class Whitespace extends TokenEater {
//     regex = /\s+/y;
//
//     GetColoredString() {
//         return `${this.content}`;
//     }
// }
//
// class VariousUnregisteredCharacters extends TokenEater {
//     regex = /[{}()\[\]<>=\-+/*:;!.,]/y
// }
//
// class Unrecognized extends TokenEater {
//     color = "#F00";
//     regex = /./y;
// }
//
// class EndOfFile extends TokenEater {
//     GetTokens(str, start_index) {
//         if (start_index === str.length)
//             return [];
//         return null;
//     }
// }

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
        let tokens = PrimitiveToken.CreatePrimitiveTokens(text);
        let new_text = "";
        for (let token of tokens) {
            new_text += token.GetColoredString();
        }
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