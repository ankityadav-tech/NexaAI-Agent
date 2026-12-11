
import { checkAgentLimit } from "../config/agentLimit.js";
import { searchTool } from "../config/tavily.js";

export const searchAgent = async (state) => {
    try {

        // Rate limit: 5 requests per minute
        await checkAgentLimit(state.userId, "search");

        // 1. Validate Search Query
        if (
            typeof state.prompt !== "string" ||
            !state.prompt.trim()
        ) {
            throw new Error("Valid search query is required.");
        }

        // 2. Execute Tavily Search
        const results = await searchTool.invoke({
            query: state.prompt.trim()
        });

        console.log("TAVILY SEARCH RESULTS:", results);

        // 3. Extract Search Results
        const searchResults = Array.isArray(results?.results)
            ? results.results
            : [];

        // 4. Format Search Results
        const formattedResults = searchResults.map((item, index) => ({
            id: index + 1,
            title: item.title || "Untitled",
            url: item.url || "",
            content: item.content || ""
        }));

        // 5. Extract Images
        const images = Array.isArray(results?.images)
            ? results.images
            : [];

        // 6. Debug Logs
        console.log("SEARCH RESULTS COUNT:", formattedResults.length);
        console.log("SEARCH IMAGES COUNT:", images.length);
        console.log("SEARCH COMPLETED SUCCESSFULLY");

        // 7. Return Updated State
        return {
            ...state,
            searchResults: formattedResults,
            images,
            searchError: ""
        };

    } catch (error) {

        // Pass rate-limit errors to the global error handler
        if (error.status === 429) {
            throw error;
        }

        // Handle Search Errors
        console.error("========== SEARCH AGENT ERROR ==========");
        console.error("MESSAGE:", error.message);
        console.error("STACK:", error.stack);
        console.error("========================================");

        return {
            ...state,
            searchResults: [],
            images: [],
            searchError: error.message || "Search failed"
        };
    }
};
