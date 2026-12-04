export class BDataPoint extends HTMLElement {
    static get mainPanel() {
        return document.getElementById("main_panel");
    }
    static symbolCollapsed = "🞂 ";
    static symbolUncollapsed = "🞃 ";
    static currentlySelected = null;
    
    // fullName: BDataPoint dict
    static register = {}
    
    get isRoot() {
        return this.parent === null;
    }
    
    get name() {
        return this.getAttribute("name");
    }
    
    get fullName() {
        if (this.parent && !this.parent.isRoot)  // root is not included in full name; it is assumed.
            return this.parent.fullName + "." + this.name;
        return this.name;
    }
    
    get parent() {
        if (this.parentElement instanceof BDataPoint)
            return this.parentElement;
        return null;
    }
    
    get content() {
        return this.querySelector(":scope > .BodyContent");
    }
    
    get children() {
        return this.querySelectorAll(":scope > b-data");
    }
    
    get isCollapsible() {
        return this.collapsibleContent !== null;
    }
    get hasContent() { return this.content !== null; }
    
    menuContainerElement = null;
    menuNameElement = null;
    collapsibleContent = null;
    
    collapsed = true;
    
    constructor() {
        super();
        this.menuNameElement = this.querySelector(":scope > .MenuName");  // Already has custom element.
        if (this.menuNameElement === null) {
            this.menuNameElement = document.createElement("p");
            this.menuNameElement.innerText = this.name;
            this.menuNameElement.classList.add("MenuName");
        }
        this.menuNameElement.classList = this.classList;

        if (this.children.length > 0) {
            this.menuNameElement.innerText = BDataPoint.symbolCollapsed + this.menuNameElement.innerText;
            this.menuNameElement.style.cursor = "pointer";
        }
        if (!this.isRoot && (this.hasContent || this.children.length > 0)) {
            this.menuNameElement.addEventListener("click", this.DisplayBodyContent.bind(this))
            this.menuNameElement.style.cursor = "pointer";
        }
        
        BDataPoint.register[this.fullName] = this;
    }
    
    CreateMenu() {
        this.menuContainerElement = document.createElement("div");
        this.menuContainerElement.appendChild(this.menuNameElement);
        let c = this.children;
        if (c.length > 0) {
            this.collapsibleContent = document.createElement("div");
            this.collapsibleContent.classList.add("Indented");

            this.collapsibleContent.classList.add("Deactivated");
            this.menuContainerElement.classList.add("Collapsible");  // TODO: Is this needless now?
            
            this.menuContainerElement.appendChild(this.collapsibleContent);
            // data_point.nesting_element = collapsible_content;
        }
        for (let c of this.children) {
            this.collapsibleContent.appendChild(c.CreateMenu());
        }
        return this.menuContainerElement;
    }
    
    DisplayBodyContent() {
        // If I'm a collapsible, and we're about to collapse, don't update body content
        if (this.isCollapsible) {
            this.HandleCollapse();
        }
        if (!this.hasContent || (this.isCollapsible && this.collapsed))
            return;
        
        if (BDataPoint.currentlySelected) {
            BDataPoint.currentlySelected.menuNameElement.classList.remove("Selected");
        }
        BDataPoint.mainPanel.innerHTML = "";
        BDataPoint.currentlySelected = this;
        
        this.menuNameElement.classList.add("Selected");
        BDataPoint.mainPanel.appendChild(this.content.cloneNode(true));
        // terminus.data_point_selected = data_point;
        BDataPoint.mainPanel.scroll(0, 0);
        // Putting it here makes it only update if there is body content. 
        window.location.hash = "#" + encodeURI(this.fullName);
    }

    HandleCollapse() {
        this.collapsed = !this.collapsed;
        if (this.collapsed) {
            this.collapsibleContent.classList.add("Deactivated");
            this.menuNameElement.innerText = BDataPoint.symbolCollapsed + this.menuNameElement.innerText.slice(3);
        }
        else {
            this.collapsibleContent.classList.remove("Deactivated");
            this.menuNameElement.innerText = BDataPoint.symbolUncollapsed + this.menuNameElement.innerText.slice(3);
        }
    }
}
customElements.define("b-data", BDataPoint);