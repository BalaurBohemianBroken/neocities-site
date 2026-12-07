export function AddCSS(text) {
    let style_sheet = document.createElement("style");
    style_sheet.textContent = text;
    document.head.appendChild(style_sheet);
}