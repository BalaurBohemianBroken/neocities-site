export function AddCSS(text) {
    let style_sheet = document.createElement("style");
    style_sheet.textContent = text;
    document.head.appendChild(style_sheet);
}

// from: https://stackoverflow.com/a/6234804
export function EscapeHTML(unsafe) {
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

export function StringToElements(html) {
    const template = document.createElement('template');
    template.innerHTML = html;
    return template.content.children;
}

export function StringToElement(html) {
    const template = document.createElement('template');
    template.innerHTML = html.trim();
    const nNodes = template.content.childNodes.length;
    if (nNodes !== 1) {
        throw new Error("string does not represent a single element.");
    }
    return template.content.firstChild;
}