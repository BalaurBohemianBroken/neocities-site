class BDisposition extends BMOH {
    static width = 30
    static get height() {
        return BDisposition.width;
    };
    
    get exhausted() {
        return this.classList.contains("Exhausted");
    }

    set exhausted(is_exhausted) {
        if (is_exhausted) {
            this.classList.add("Exhausted");
        }
        else {
            this.classList.remove("Exhausted");
        }
    }
    
    constructor() {
        super();
        this.style.width = BDisposition.width + "px";
        this.style.height = BDisposition.height + "px";
        this.classList.add("Disposition");
    }
    
    AddImg(src) {
        const img = new MOHImg();
        img.src = src;
        img.style.width = "100%";
        img.style.height = "100%";
        img.style.object_fit = "contain";
        this.appendChild(img);
    }
}

class Dread extends BDisposition {
    constructor() {
        // TODO ART: Dread art.
        super();
        this.classList.add("Dread");
        this.AddImg("Resources/MEMORIES OF HIM/Sprites/passion.png");
    }
}
customElements.define("b-dread", Dread);

class Despair extends BDisposition {
    constructor() {
        // TODO ART: Despair art.
        super();
        this.classList.add("Despair");
        this.AddImg("Resources/MEMORIES OF HIM/Sprites/passion.png");
    }
}
customElements.define("b-despair", Despair);

// Also longing, desire.
class Passion extends BDisposition {
    constructor() {
        super();
        this.classList.add("Passion");
        this.AddImg("Resources/MEMORIES OF HIM/Sprites/passion.png");
    }
}
customElements.define("b-passion", Passion);

class Hope extends BDisposition {
    constructor() {
        super();
        this.classList.add("Hope");
        this.AddImg("Resources/MEMORIES OF HIM/Sprites/eye.png");
    }
}
customElements.define("b-hope", Hope);

class Insight extends BDisposition {
    constructor() {
        super();
        this.classList.add("Insight");
        this.AddImg("Resources/MEMORIES OF HIM/Sprites/eye.png");
    }
}
customElements.define("b-insight", Insight);