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
