
import { TavilySearch } from "@langchain/tavily";

if (!process.env.TAVILY_API_KEY) {
    throw new Error("TAVILY_API_KEY is missing in Agent .env");
}

export const searchTool = new TavilySearch({
    maxResults: 5,
    topic: "general",
    includeImages: true
});
