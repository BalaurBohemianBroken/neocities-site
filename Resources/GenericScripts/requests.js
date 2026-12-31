export function RequestJSON(url, callback) {
    const my_request = new Request(url);
    fetch(my_request)
        .then((response) => response.json())
        .then((data) => { callback(data); })
        .catch(console.error);
}

export function RequestText(url, callback) {
    const my_request = new Request(url);
    fetch(my_request)
        .then((response) => response.text())
        .then((data) => { callback(data); })
        .catch(console.error);
}



export function GetSVGData(svgUrl, callback) {
    // this shit is stupid, shouldn't be this hard
    const my_request = new Request(svgUrl);
    fetch(my_request)
        .then((response) => response.text())
        .then((data) => {
            let parser = new DOMParser();
            let svg_doc = parser.parseFromString(data, "image/svg+xml");
            let path_element = svg_doc.querySelector("path");
            let path_data = path_element.getAttribute("d");
            callback(path_data);
        })
        .catch(console.error);
}