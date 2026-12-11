
import { StateGraph } from "@langchain/langgraph";

import { agentState } from "./state.js";
import { router } from "./router.js";

import { chatAgent } from "../agents/chat.agent.js";
import { searchAgent } from "../agents/search.agent.js";
import { codingAgent } from "../agents/coding.agent.js";
import { pdfAgent } from "../agents/pdf.agent.js";
import { pptAgent } from "../agents/ppt.agent.js";
import { GenimageAgent } from "../agents/Genimage.agent.js";
import { pdfRag } from "../agents/pdfRag.agent.js";
import { imageAnalyzer } from "../agents/imageAnalyzer.agent.js";

const workflow = new StateGraph(agentState);

// Add Nodes
workflow.addNode("router", router);

workflow.addNode("chat", chatAgent);
workflow.addNode("search", searchAgent);
workflow.addNode("coding", codingAgent);
workflow.addNode("pdf", pdfAgent);
workflow.addNode("ppt", pptAgent);
workflow.addNode("Genimage", GenimageAgent);
workflow.addNode("pdfRag", pdfRag);
workflow.addNode("imageAnalyzer", imageAnalyzer);

// Start Edge
workflow.addEdge("__start__", "router");

// Conditional Routing
workflow.addConditionalEdges(
    "router",
    (state) => {

        const selectedAgent = state.agent;

        const routes = {
            chat: "chat",
            search: "search",
            coding: "coding",
            pdf: "pdf",
            ppt: "ppt",
            image: "Genimage",
            pdfRag: "pdfRag",
            imageAnalyzer: "imageAnalyzer"
        };

        return routes[selectedAgent] || "chat";
    },
    {
        chat: "chat",
        search: "search",
        coding: "coding",
        pdf: "pdf",
        ppt: "ppt",
        Genimage: "Genimage",
        pdfRag: "pdfRag",
        imageAnalyzer: "imageAnalyzer"
    }
);

// Edges
workflow.addEdge("search", "chat");

workflow.addEdge("chat", "__end__");
workflow.addEdge("coding", "__end__");
workflow.addEdge("pdf", "__end__");
workflow.addEdge("ppt", "__end__");
workflow.addEdge("Genimage", "__end__");
workflow.addEdge("pdfRag", "__end__");
workflow.addEdge("imageAnalyzer", "__end__");

// Compile
export const graph = workflow.compile();
