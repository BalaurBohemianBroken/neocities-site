class StarLayer {
    static parallaxMultiplier = 0.01;  // How much layers move
    static lerpSpeed = 0.05;  // How fast layers move
    
    canvas = null;
    parallaxRate = 1;  // How much this specific layer moves, compared to average.
    get parallaxSpeed() { return this.parallaxRate * StarLayer.parallaxMultiplier; }
    get position() {
        let x = Number(this.canvas.style.left.slice(0, -2));
        let y = Number(this.canvas.style.top.slice(0, -2));
        return new Vector2(x, y);
    }
    
    constructor(width, height, parallax_rate = 1) {
        this.canvas = document.createElement("canvas");
        this.canvas.style.display = "none";
        this.canvas.width = width;
        this.canvas.height = height;
        this.parallaxRate = parallax_rate;
    }
    
    MoveTowards(target) {
        target = target.Multiply(this.parallaxSpeed);
        this.canvas.style.left = Lerp(Number(this.position.x), target.x, StarLayer.lerpSpeed) + "px";
        this.canvas.style.top = Lerp(Number(this.position.y), target.y, StarLayer.lerpSpeed) + "px";
    }

    ScatterImages(image, count, image_size_min=1, image_size_max=1) {
        let ctx = this.canvas.getContext("2d");
        for (let i = 0; i < count; i++) {
            let x = RandomRange(0, this.canvas.width);
            let y = RandomRange(0, this.canvas.height);
            let scale = RandomRange(image_size_min, image_size_max);
            let w = scale * image.width;
            let h = scale * image.height;
            ctx.drawImage(image, x, y, w, h);
        }
    }

    // should move this to math module if i reuse it
}

class StarController {
    _enabled = true;  // Required for update event to run.
    stars = null;
    starContainer = null;
    layers = [];
    masterCanvas = null;
    loaded = false;
    
    imgAmount = 0;
    imgLoaded = 0;
    moneyClip = null;
    
    constructor() {
        // MOH.update.add(this);
        // document.addEventListener("mousemove", this.Update.bind(this));
        setInterval(() => {this.Update()}, 1000/60);
        this.LoadStars();
    }
    
    Update() {
        this.MoveToTarget(MOH.mousePosition);
        this.Render();
    }
    
    // TODO PERF: This is probably very expensive. If I can, I should think about optimitizing it. If I can't, add a toggle for the effect.
    Render() {
        if (!this.loaded)
            return;
        let ctx = this.masterCanvas.getContext("2d");
        ctx.reset();
        // Merge layers into master canvas.
        for (const layer of this.layers) {
            ctx.drawImage(layer.canvas, layer.position.x, layer.position.y);
        }
        this.starContainer.innerHTML = "";
        
        // Crop out the 90x90 regions that cover the money cards, and make these canvases.
        for (const money of Money.instances) {
            if (!money._enabled)
                continue;
            
            let img = money.cardArt_e.children[0];
            let img_rect = img.getBoundingClientRect();
            let x = img_rect.x;
            let y = img_rect.y;
            let w = img_rect.width;
            let h = img_rect.height;
            
            let c = document.createElement("canvas");
            c.style.position = "absolute";
            c.style.zIndex = money.renderController.positionGlobal;
            c.width = w;
            c.height = h;
            c.style.left = x + "px";
            c.style.top = y + "px";
            
            // Extract relevant area from master canvas.
            let m_ctx = c.getContext("2d");
            m_ctx.globalAlpha = 0.8;
            m_ctx.drawImage(this.masterCanvas,
                x, y, w, h,
                0, 0, w, h);
            
            // Mask the img within this much smaller canvas
            m_ctx.globalCompositeOperation = "destination-in";
            m_ctx.drawImage(img, 0, 0, w, h);
            
            this.starContainer.appendChild(c);
        }
        // this.starContainer.appendChild(this.masterCanvas);

    }

    LoadStars() {
        if (this.loaded)
            return;
        this.stars = {
            "star": "/Resources/MEMORIES OF HIM/Sprites/Stars/star.png",
            "starRed": "/Resources/MEMORIES OF HIM/Sprites/Stars/star-red.png",
            "starPink": "/Resources/MEMORIES OF HIM/Sprites/Stars/star-pink.png",
            "starBlue": "/Resources/MEMORIES OF HIM/Sprites/Stars/star-blue.png",
            "starPurple": "/Resources/MEMORIES OF HIM/Sprites/Stars/star-purple.png",
            "starYellow": "/Resources/MEMORIES OF HIM/Sprites/Stars/star-yellow.png",
        };
        this.imgAmount = Object.keys(this.stars).length;

        GetSVGData(Money.moneyUrl, this.ClipLoaded.bind(this));
        this.imgAmount += 1;
        
        for (const key of Object.keys(this.stars)) {
            let img = new Image();
            img.onload = this.Loaded.bind(this);
            img.src = this.stars[key];
            this.stars[key] = img;
        }
    }
    
    ClipLoaded(clip_data) {
        this.moneyClip = new Path2D(clip_data);
        this.Loaded();
    }
    
    Loaded() {
        if (++this.imgLoaded === this.imgAmount)
            this.Init();
    }
    
    Init() {
        this.starContainer = document.createElement("div");
        this.starContainer.setAttribute("id", "stars");
        this.starContainer.style.position = "absolute";
        this.starContainer.style.top = "0";
        this.starContainer.style.pointerEvents = "none";
        
        this.masterCanvas = document.createElement("canvas");
        // TODO: Change how bg-stars scales and positions on different resolutions.
        // TODO: Change origin to bottom right of screen to prevent deadzone in to left.
        this.masterCanvas.width = 1920;
        this.masterCanvas.height = 1080;
        
        document.body.appendChild(this.starContainer);
        
        this.layers.push(new StarLayer(1920, 1080, 0.25));
        this.layers.push(new StarLayer(1920, 1080, 0.5));
        this.layers.push(new StarLayer(1920, 1080, 1));
        
        let m = 30;
        this.layers[0].ScatterImages(this.stars["star"], m * 250, 0.1, 0.25);
        this.layers[0].ScatterImages(this.stars["starRed"], m * 250, 0.1, 0.25);

        this.layers[1].ScatterImages(this.stars["star"], m * 100, 0.25, 0.4);
        this.layers[1].ScatterImages(this.stars["starRed"], m * 100, 0.25, 0.4);
        this.layers[1].ScatterImages(this.stars["starPink"], m * 100, 0.2, 0.35);
        this.layers[1].ScatterImages(this.stars["starPink"], m * 30, 0.35, 0.5);

        this.layers[2].ScatterImages(this.stars["starPurple"], m * 80, 0.4, 0.6);
        this.layers[2].ScatterImages(this.stars["starPurple"], m * 20, 0.6, 0.8);
        this.layers[2].ScatterImages(this.stars["star"], m * 70, 0.3, 0.45);
        this.layers[2].ScatterImages(this.stars["star"], m * 50, 0.45, 0.6);
        this.layers[2].ScatterImages(this.stars["star"], m * 25, 0.5, 0.7);
        this.layers[2].ScatterImages(this.stars["star"], m * 25, 0.7, 0.9);
        
        this.loaded = true;
    }
    
    MoveToTarget(target) {
        if (target === null)
            return;
        for (const layer of this.layers) {
            layer.MoveTowards(target);
        }
    }
}

new StarController();