import { BDataPoint } from "/Resources/Terminus/Elements/b-datapoint.js";
import { RequestText } from "/Resources/GenericScripts/requests.js";

class Terminus {
    get mainPanel() {
        return document.getElementById("main_panel");
    }
    get menuPanel() {
        return document.getElementById("side_panel");
    }
    get dataRoot() { return document.getElementById("unparsed_data"); }
    
    poemAnalyses = {}
    
    constructor() {
        let menu = this.dataRoot.CreateMenu();
        let root_content = menu.children[1];
        root_content.classList.remove("Deactivated");
        root_content.classList.remove("Indented");
        this.menuPanel.appendChild(menu.children[1]);

        // Open and select based on fragment.
        let fragment = this.GetFragment();
        if (fragment in BDataPoint.register) {
            this.OpenDataPoint(fragment);
        }
        else {
            this.OpenDataPoint("whoami");
        }

        addEventListener("hashchange", this.FragmentChanged.bind(this));
        RequestText("/Resources/Stickers/count.txt", this.UpdateStickerCount.bind(this));
        this.InitPoemAnalysis();
        
        // GetStickerCount();
        // InitPoemAnalysis();
    }

    GetFragment() {
        return decodeURIComponent(window.location.hash.substring(1))
    }
    
    FragmentChanged() {
        this.OpenDataPoint(this.GetFragment());
    }
    
    OpenDataPoint(full_name) {
        // console.log("Opening data point: " + full_name);
        let target_data_point = BDataPoint.register[full_name];
        if (target_data_point == null) {
            console.error("No data point with name: " + full_name);
            return;
        }
        if (BDataPoint.currentlySelected !== null &&
            BDataPoint.currentlySelected.fullName === full_name)
            return;
        
        let counter = 0;  // Guard against reference loops.
        let chain = [target_data_point];
        while (true) {
            if (counter >= 10) {
                console.error("Hit forcebreak while trying to open DataPoint named: " + full_name);
                return;
            }
            target_data_point = target_data_point.parent;
            if (target_data_point == null || target_data_point.isRoot) {
                break;
            }
            chain.unshift(target_data_point);
            counter++;
        }

        // Click down the chain!
        for (const data_point of chain) {
            if (data_point.isCollapsible && !data_point.collapsed) {
                data_point.menuNameElement.click();  // Double click ensures it remains open.
            }
            data_point.menuNameElement.click();
        }
    }
    
    UpdateStickerCount(sticker_page_text) {
        let count = sticker_page_text.split('\n')[0];
        document.getElementById("stickerCount").innerText = count;
    }

    InitPoemAnalysis() {
        let analyses = document.getElementsByClassName("PoemAnalysis");
        let analysis_dict = {};
        for (let analysis of analyses) {
            let panel = analysis.querySelector(".AnalysisPanel");
            let analysis_data = {
                entries: {},
                nodes: {},
                entry_active: null,
                nodes_active: [],
                analysis: analysis,
                analysis_panel: panel,
            };

            let analysis_entries = analysis.querySelectorAll(".AnalysisEntry");
            for (let entry of analysis_entries) {
                let entry_id = entry.dataset.id;
                analysis_data.entries[entry_id] = entry;
            }

            let analysis_nodes = analysis.querySelectorAll(".AnalysisNode");
            for (let node of analysis_nodes) {
                let node_id = node.dataset.id;
                // Since an analysis node can relate to multiple spots of the poem, it needs to be an array.
                if (!(node_id in analysis_data.nodes)) {
                    analysis_data.nodes[node_id] = [];
                }
                analysis_data.nodes[node_id].push(node);

                node.addEventListener("click", function() {Terminus.SetAnalysisFocus(analysis_data, node_id)});
            }
            analysis_dict[analysis] = analysis_dict;
        }

        this.poemAnalyses = analysis_dict;
    }

    static SetAnalysisFocus(analysis_data, node_id) {
        // Deselect old node
        for (let node of analysis_data.nodes_active) {
            node.classList.remove("AnalysisNodeSelected");
        }
        analysis_data.nodes_active = {};
        // Hide old entry
        if (analysis_data.entry_active !== null) {
            analysis_data.entry_active.style.display = "";
            analysis_data.entry_active = null
        }

        // Select the nodes
        analysis_data.nodes_active = analysis_data.nodes[node_id];
        for (let node of analysis_data.nodes_active) {
            node.classList.add("AnalysisNodeSelected");
        }
        // Display the entry
        analysis_data.entry_active = analysis_data.entries[node_id];
        analysis_data.entry_active.style.display = "inline";

        // Reset entry scroll
        analysis_data.analysis_panel.scrollTop = 0;
    }
}

new Terminus();