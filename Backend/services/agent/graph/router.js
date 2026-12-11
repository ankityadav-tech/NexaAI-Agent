
import { getModel } from "../config/llmModels.js";
import { getMemory } from "../config/memory.js";

export const router = async (state) => {

    // 1. Manual agent selection
    const allowedAgents = [
        "chat",
        "search",
        "coding",
        "pdf",
        "ppt",
        "image",
        "pdfRag",
        "imageAnalyzer"
    ];

    if (state.agent && state.agent !== "auto") {

        const selectedAgent = allowedAgents.includes(state.agent)
            ? state.agent
            : "chat";

        console.log("MANUAL AGENT SELECTED:", selectedAgent);

        return {
            ...state,
            agent: selectedAgent
        };
    }

    // 2. File-based routing
    if (state.file?.mimetype === "application/pdf") {

        console.log("PDF FILE DETECTED: PDF RAG");

        return {
            ...state,
            agent: "pdfRag"
        };
    }

    if (state.file?.mimetype?.startsWith("image/")) {

        console.log("IMAGE FILE DETECTED: IMAGE ANALYZER");

        return {
            ...state,
            agent: "imageAnalyzer"
        };
    }

    try {

        // 3. Get Router Model
        const llm = getModel("router");

        // 4. Get Conversation History
        const history = await getMemory(state.conversationId);

        const conversationHistory = Array.isArray(history)
            ? history
            : [];

        // 5. Remove Current Prompt if Already Saved
        const lastMessage =
            conversationHistory[conversationHistory.length - 1];

        const isCurrentPromptSaved =
            lastMessage?.role === "user" &&
            lastMessage?.content === state.prompt;

        const previousHistory = isCurrentPromptSaved
            ? conversationHistory.slice(0, -1)
            : conversationHistory;

        // 6. Recent Conversation Context
        const recentHistory = previousHistory
            .slice(-6)
            .map((msg) => `${msg.role}: ${msg.content}`)
            .join("\n");

        // 7. Router Prompt
        const prompt = `
You are an intelligent AI agent router.

Available agents:
- chat
- search
- coding
- pdf
- ppt
- image

ROUTING RULES:

1. SEARCH AGENT:
Select search for:
- Brand official website links.
- Company website links.
- Product website links.
- Finding any website or webpage.
- Company and brand information.
- Online services and platforms.
- Latest information and current events.
- News and internet research.
- Product prices and comparisons.
- Finding online resources.
- Questions containing "search", "find", "look up", "website", "link", or "official website".

Examples:
"Give me Nike website link" -> search
"Amazon official website" -> search
"Find Apple's official website" -> search
"Tell me about Microsoft company" -> search
"Latest AI news" -> search
"Find best laptops" -> search

2. CHAT AGENT:
Select chat for:
- Greetings.
- General conversation.
- Definitions and explanations.
- Educational questions.
- Conceptual discussions.
- General knowledge not requiring current internet information.

3. CODING AGENT:
Select coding for:
- Programming.
- Debugging.
- Code generation.
- Software development.
- Programming errors.

4. PDF AGENT:
Select pdf for:
- PDF creation.
- PDF generation.
- Creating downloadable PDF documents.

5. PPT AGENT:
Select ppt for:
- Presentation creation.
- PPT generation.
- Creating presentation slides.

6. IMAGE AGENT:
Select image for:
- Image generation requests.
- Creating or generating pictures.
- Text-to-image requests.

IMPORTANT:
- Understand the user's actual intent.
- Use previous conversation to understand follow-up questions.
- If the user asks for a website link, always select search.
- Do not select chat for a request that requires finding an actual website.
- Uploaded PDF and image files are already handled by file-based routing.
- Do not select pdfRag or imageAnalyzer for text-only requests.

Previous Conversation:
${recentHistory || "No previous conversation."}

Current User Query:
${state.prompt}

Return ONLY one word:
chat
search
coding
pdf
ppt
image
`;

        console.log("========== ROUTER START ==========");
        console.log("USER QUERY:", state.prompt);

        // 8. Invoke Model
        const response = await llm.invoke(prompt);

        // 9. Extract Response
        const rawContent = response?.content;

        const content = typeof rawContent === "string"
            ? rawContent
            : Array.isArray(rawContent)
                ? rawContent
                    .map((item) =>
                        typeof item === "string"
                            ? item
                            : item.text || ""
                    )
                    .join("")
                : "";

        // 10. Validate Selected Agent
        const selectedAgent = content
            .trim()
            .toLowerCase()
            .replace(/[^a-z]/g, "");

        const agent = [
            "chat",
            "search",
            "coding",
            "pdf",
            "ppt",
            "image"
        ].includes(selectedAgent)
            ? selectedAgent
            : "chat";

        console.log("ROUTER RAW RESPONSE:", content);
        console.log("SELECTED AGENT:", agent);
        console.log("========== ROUTER END ==========");

        return {
            ...state,
            agent
        };

    } catch (error) {

        console.error("========== ROUTER ERROR ==========");
        console.error("MESSAGE:", error.message);
        console.error("STACK:", error.stack);
        console.error("==================================");

        throw error;
    }
};
