
import api from "../../utils/axios";

async function sendMessage(
    payload,
    {
        onToken,
        onThinking,
        onDone,
        signal
    } = {}
) {
    let reader = null;

    try {
        console.log("API REQUEST:", payload);

        const baseURL = api.defaults.baseURL;

        if (!baseURL) {
            throw new Error("API baseURL is not configured.");
        }

        const url = `${baseURL.replace(/\/$/, "")}/api/agent/chat`;

        // Prepare request headers
        const headers = new Headers();

        const commonHeaders = api.defaults.headers.common || {};

        Object.entries(commonHeaders).forEach(([key, value]) => {
            if (
                typeof value === "string" &&
                key.toLowerCase() !== "content-type" &&
                key.toLowerCase() !== "accept"
            ) {
                headers.set(key, value);
            }
        });

        headers.set("Accept", "text/event-stream");

        // Send streaming request
        const response = await fetch(url, {
            method: "POST",
            headers,
            body: payload,
            credentials: "include",
            signal
        });

        // Handle HTTP errors
        if (!response.ok) {

            const errorText = await response.text();

            let errorData = {};

            try {
                errorData = JSON.parse(errorText);
            } catch {
                errorData = {};
            }

            const error = new Error(
                errorData.message ||
                errorData.error ||
                "Something went wrong while connecting to NexaAI."
            );

            error.status = errorData.status || response.status;
            error.data = errorData;

            error.retryAfter = errorData.retryAfter || null;
            error.remainingTime = errorData.remainingTime || null;

            throw error;
        }

        // Validate SSE response
        const contentType = response.headers.get("content-type") || "";

        if (!contentType.includes("text/event-stream")) {

            const errorText = await response.text();

            throw new Error(
                `Expected SSE response but received: ${contentType || "unknown content type"}. ${errorText.slice(0, 200)}`
            );
        }

        if (!response.body) {
            throw new Error("Streaming response is not supported.");
        }

        console.log("SSE CONNECTION ESTABLISHED");

        reader = response.body.getReader();

        const decoder = new TextDecoder("utf-8");

        let buffer = "";
        let finalData = null;

        // Process individual SSE event
        const processEvent = (rawEvent) => {

            if (!rawEvent.trim()) {
                return;
            }

            let eventName = "message";
            const dataLines = [];

            rawEvent.split(/\r?\n/).forEach((line) => {

                if (line.startsWith("event:")) {
                    eventName = line.slice(6).trim();
                }

                else if (line.startsWith("data:")) {
                    dataLines.push(line.slice(5).replace(/^ /, ""));
                }

            });

            if (dataLines.length === 0) {
                return;
            }

            let eventData;

            try {
                eventData = JSON.parse(dataLines.join("\n"));
            } catch {
                throw new Error("Invalid SSE event data received.");
            }

            // Thinking event
            if (eventName === "thinking") {

                console.log("AI THINKING:", eventData);

                onThinking?.(eventData);
            }

            // Token event
            else if (eventName === "token") {

                const token = eventData.content || "";

                if (token) {
                    onToken?.(token);
                }
            }

            // Final response event
            else if (eventName === "done") {

                console.log("AI RESPONSE COMPLETED:", eventData);

                finalData = eventData;

                onDone?.(eventData);
            }

            // Error event
            else if (eventName === "error") {

                const error = new Error(
                    eventData.message || "AI generation failed."
                );

                error.status = eventData.status || 500;

                error.data = eventData;

                error.retryAfter = eventData.retryAfter || null;

                error.remainingTime = eventData.remainingTime || null;

                console.error("AGENT ERROR EVENT:", eventData);

                throw error;
            }
        };

        // Read stream
        while (true) {

            const { done, value } = await reader.read();

            if (done) {
                break;
            }

            buffer += decoder.decode(value, {
                stream: true
            });

            const events = buffer.split(/\r?\n\r?\n/);

            buffer = events.pop() || "";

            for (const event of events) {
                processEvent(event);
            }
        }

        // Flush remaining UTF-8 characters
        buffer += decoder.decode();

        // Process remaining event
        if (buffer.trim()) {
            processEvent(buffer);
        }

        // Ensure final response arrived
        if (!finalData) {
            throw new Error(
                "Streaming ended without receiving the final response."
            );
        }

        console.log("API SUCCESS:", finalData);

        return finalData;

    } catch (error) {

        if (reader) {
            await reader.cancel().catch(() => {});
        }

        console.error("API ERROR MESSAGE:", error.message);

        if (error.status === 429) {

            console.log("RATE LIMIT EXCEEDED");

            console.log("RETRY AFTER:", error.retryAfter);

            console.log("REMAINING TIME:", error.remainingTime);
        }

        if (error.name !== "AbortError") {
            console.error("STREAMING ERROR:", error);
        }

        throw error;

    } finally {

        reader?.releaseLock();
    }
}

export default sendMessage;
