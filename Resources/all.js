/// This provides cross-site functionality, such as which pages have been visited.
/// Data is stored in localstorage, not in cookies. doesn't leave your pc :)

class All {
    keyboard_history = [];
    keyboard_history_max = 20;

    codes_max = 20;
    codes = {
        70068064: this.BlueRose.bind(this)  // do i?
    };

    br_style = `
    .BlueRose {
        display: none; 
    }`;
    br_stylesheet = null;
    
    constructor() {
        this.MarkPageVisited();

        document.addEventListener("keydown", this.CodeListener.bind(this));

        this.br_stylesheet = document.createElement("style");
        this.br_stylesheet.textContent = this.br_style;
        document.head.appendChild(this.br_stylesheet);
        
        if ("blue rose" in this.GetCodesFound())
            this.BlueRose();
    }

    CodeListener(keypress) {
        this.keyboard_history.unshift(keypress.key);
        let size = Math.min(this.keyboard_history_max, this.keyboard_history.length);
        this.keyboard_history = this.keyboard_history.slice(0, size);
        this.CheckForCodes(this.keyboard_history);
    }

    CheckForCodes(values) {
        // This is pretty much just for fun and so i can surprise my friends with hidden content
        // It's not a secure hiding place! :)
        let code = "";
        for (let i = 0; i < this.codes_max; i++) {
            if (i >= values.length)
                break;
            // This reads the array from the front, but reverses the order.
            code = values[i] + code;
            let h = hash_code(code);
            if (h in this.codes)
                this.codes[h]();
        }
    }
    
    MarkPageVisited() {
        let visited = this.GetPagesVisited();

        let t = Date.now();
        let p = window.location.pathname;
        let count = 1;
        if (p in visited) {
            count = visited[p].count + 1;
        }
        visited[p] = {"time": t, "count": count};

        localStorage.setItem("visited", JSON.stringify(visited));
    }

    // Stored as [{page_name: {date: int, count: int}}, ...]
    GetPagesVisited() {
        let existing_cookie = localStorage.getItem("visited");
        if (existing_cookie == null)
            return {};
        return JSON.parse(existing_cookie);
    }

    AddCodeFound(code) {
        let codes = this.GetCodesFound();
        codes[code] = true;
        localStorage.setItem("codes", JSON.stringify(codes));
    }

    BlueRose() {
        this.AddCodeFound("blue rose");
        this.br_stylesheet.textContent = `.BlueRose {background-color: #08608287;}`
    }
    
    GetCodesFound() {
        let existing_cookie = localStorage.getItem("codes");
        if (existing_cookie == null)
            return {};
        return JSON.parse(existing_cookie);
    }
}

function hash_code(str) {
    // From: https://stackoverflow.com/a/8831937
    // I thought about using a more secure hashing function.
    // But for one, this is all client side
    // two this stuff isn't very hidden anyway
    // three if someone wants to crack this that sounds fun
    // and four the secure stuff will be server side.
    let hash = 0;
    for (let i = 0, len = str.length; i < len; i++) {
        let chr = str.charCodeAt(i);
        hash = (hash << 5) - hash + chr;
        hash |= 0; // Convert to 32bit integer
    }
    return hash;
}

new All();