
import { invalidateMemory } from "../config/memory.js";
import { graph } from "../graph/graph.js";
import axios from "axios";

// Extract readable text from LangChain content
const extractText = (content) => {
    if (typeof content === "string") {
        return content;
    }

    if (Array.isArray(content)) {
        return content.map((item) => {
            if (typeof item === "string") {
                return item;
            }

            if (item?.type === "text") {
                return item.text || "";
            }

            return "";
        }).join("");
    }

    return "";
};

// Convert different response formats into plain text
const getResponseText = (value) => {
    if (typeof value === "string") {
        return value;
    }

    if (Array.isArray(value)) {
        return extractText(value);
    }

    if (value?.content !== undefined) {
        return extractText(value.content);
    }

    return "";
};

// Send SSE event
const sendEvent = (res, event, data) => {
    if (res.writableEnded || res.destroyed) {
        return;
    }

    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
};

export const agent = async (req, res) => {

    let streamingStarted = false;

    try {

        const {
            prompt = "",
            conversation,
            agent: selectedAgent = "auto"
        } = req.body;

        const file = req.file;
        const userId = req.headers["x-user-id"];

        console.log("\n========== AGENT REQUEST ==========");
        console.log("PROMPT:", prompt);
        console.log("CONVERSATION:", conversation);
        console.log("SELECTED AGENT:", selectedAgent);
        console.log("USER ID:", userId);
        console.log("FILE:", file?.originalname || "No file");
        console.log("===================================\n");

        // 1. Validate request
        if (
            typeof prompt !== "string" ||
            !conversation ||
            (!prompt.trim() && !file)
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid prompt or uploaded file and conversation are required"
            });
        }

        // 2. Validate authentication
        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "User ID missing. Authentication required."
            });
        }

        const conversationId = conversation;

        // Support file-only requests
        const userPrompt = prompt.trim() ||
            "Please analyze the uploaded file.";

        console.log("AGENT REQUEST STARTED:", conversationId);

        // 3. Save user message
        console.log("STEP 1: Saving user message");

        await axios.post(
            `${process.env.CHAT_SERVICE}/save-message`,
            {
                conversationId,
                role: "user",
                content: userPrompt
            }
        );

        console.log("USER MESSAGE SAVED");

        // 4. Invalidate memory cache
        console.log("STEP 2: Invalidating memory");

        await invalidateMemory(conversationId);

        console.log("MEMORY INVALIDATED");

        // 5. Start SSE response
        res.status(200);

        res.setHeader(
            "Content-Type",
            "text/event-stream; charset=utf-8"
        );

        res.setHeader(
            "Cache-Control",
            "no-cache, no-transform"
        );

        res.setHeader("Connection", "keep-alive");
        res.setHeader("X-Accel-Buffering", "no");

        res.flushHeaders?.();

        streamingStarted = true;

        sendEvent(res, "thinking", {
            message: "NexaAI is thinking..."
        });

        // 6. Start LangGraph streaming
        console.log("STEP 3: Starting LangGraph streaming");

        let finalResult = null;
        let streamedResponse = "";

        const eventStream = await graph.streamEvents(
            {
                prompt: userPrompt,
                conversationId,
                agent: selectedAgent,
                file,
                userId
            },
            {
                version: "v2"
            }
        );

        for await (const event of eventStream) {

            // 7. Receive model tokens
            if (event.event === "on_chat_model_stream") {

                const content = extractText(
                    event.data?.chunk?.content
                );

                if (content) {

                    streamedResponse += content;

                    sendEvent(res, "token", {
                        content
                    });
                }
            }

            // 8. Capture final graph output
            if (
                event.event === "on_chain_end" &&
                event.name === "LangGraph"
            ) {
                finalResult = event.data?.output;
            }
        }

        console.log("LANGGRAPH STREAM COMPLETED");

        // 9. Extract final AI response
        const lastMessage = finalResult?.messages?.at(-1);

        const response =
            getResponseText(finalResult?.aiResponse) ||
            getResponseText(finalResult?.response) ||
            getResponseText(finalResult?.output) ||
            getResponseText(lastMessage) ||
            streamedResponse;

        if (!response || !response.trim()) {
            throw new Error(
                "AI returned an empty response. Check LangGraph output."
            );
        }

        const images = finalResult?.images || [];
        const artifacts = finalResult?.artifacts || [];

        console.log("FINAL AI RESPONSE RECEIVED");

        // 10. Save assistant message
        console.log("STEP 4: Saving assistant message");

        await axios.post(
            `${process.env.CHAT_SERVICE}/save-message`,
            {
                conversationId,
                role: "assistant",
                content: response,
                images,
                artifacts
            }
        );

        console.log("ASSISTANT MESSAGE SAVED");

        // 11. Invalidate memory cache
        console.log("STEP 5: Invalidating memory");

        await invalidateMemory(conversationId);

        console.log("MEMORY INVALIDATED");

        // 12. Send final event
        sendEvent(res, "done", {
            aiResponse: response,
            images,
            artifacts
        });

        console.log("AGENT STREAMING SUCCESS");

        if (!res.destroyed && !res.writableEnded) {
            return res.end();
        }

    } catch (error) {

        console.error("\n========== AGENT ERROR ==========");
        console.error("MESSAGE:", error.message);
        console.error("STATUS:", error.status || error.response?.status);
        console.error("ERROR DATA:", error.data);
        console.error("REQUEST URL:", error.config?.url);
        console.error("REQUEST METHOD:", error.config?.method);
        console.error("RESPONSE DATA:", error.response?.data);
        console.error("STACK:", error.stack);
        console.error("=================================\n");

        // Extract actual error status and data
        const status =
            error.status ||
            error.response?.status ||
            500;

        const errorData = error.data || {};

        const message =
            errorData.message ||
            error.response?.data?.message ||
            error.message ||
            "Agent error";

        // If SSE has already started
        if (streamingStarted) {

            if (!res.destroyed && !res.writableEnded) {

                sendEvent(res, "error", {

                    success: false,

                    status,

                    ...errorData,

                    message,

                    retryAfter: errorData.retryAfter || null,

                    remainingTime: errorData.remainingTime || null

                });

                return res.end();
            }

            return;
        }

        // Normal JSON error before SSE starts
        return res.status(status).json({

            success: false,

            status,

            ...errorData,

            message,

            details: error.response?.data || null

        });
    }
};
