
import { ChatGroq } from "@langchain/groq";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ChatOpenRouter } from "@langchain/openrouter";

// Groq Model (Primary)
const model = new ChatGroq({
    apiKey: process.env.GROQ_API_KEY,
    model: "openai/gpt-oss-120b",
    temperature: 0.7
});

// Gemini Model (Fallback)
const gemini = new ChatGoogleGenerativeAI({
    apiKey: process.env.GEMINI_API_KEY,
    model: "gemini-3.6-flash",
    temperature: 0.7
});



const openrouter = new ChatOpenRouter({
    model: "deepseek/deepseek-chat",
    temperature: 0,
    maxTokens: 8000
});
// Environment Check
console.log("GEMINI KEY EXISTS:", !!process.env.GEMINI_API_KEY);
console.log("GROQ KEY EXISTS:", !!process.env.GROQ_API_KEY);

// Model Selection
export const getModel = (agent) => {

    switch (agent) {

        case "router":
        case "chat":
        case "search":
        case "coding":
            return openrouter;
        case "pdf":
        case "ppt":
        case "image":
            return model;
        case "imageAnalyzer":
            return gemini;

        default:
            return model;
    }
};
