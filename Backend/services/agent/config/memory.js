
import redis from "../../../shared/redis/redis.js";
import { getMessages } from "../utils/getMessages.js";

const CACHE_EXPIRY = 24 * 60 * 60;

// Get complete conversation history from MongoDB
const getDatabaseMessages = async (conversationId) => {

    const result = await getMessages(conversationId);

    const messages = Array.isArray(result)
        ? result
        : result?.messages;

    if (!Array.isArray(messages)) {
        throw new Error("Invalid conversation history from database");
    }

    return messages;
};


// 1. GET MEMORY
export const getMemory = async (conversationId) => {

    try {
        const key = `messages-${conversationId}`;

        // Check Redis first
        const cached = await redis.get(key);

        if (cached) {
            return JSON.parse(cached);
        }

        // If cache does not exist, fetch from MongoDB
        const messages = await getDatabaseMessages(conversationId);

        // Save history in Redis
        await redis.set(
            key,
            JSON.stringify(messages),
            "EX",
            CACHE_EXPIRY
        );

        return messages;

    } catch (error) {
        console.error("GET MEMORY ERROR:", error);
        throw error;
    }
};


// 2. ADD MESSAGE
export const addMessage = async (conversationId, role, content) => {

    try {
        const key = `messages-${conversationId}`;

        let messages = await getMemory(conversationId);

        const lastMessage = messages[messages.length - 1];

        const alreadyExists =
            lastMessage?.role === role &&
            lastMessage?.content === content;

        if (!alreadyExists) {
            messages.push({ role, content });
        }

        await redis.set(
            key,
            JSON.stringify(messages),
            "EX",
            CACHE_EXPIRY
        );

        return messages;

    } catch (error) {
        console.error("ADD MESSAGE ERROR:", error);
        throw error;
    }
};


// 3. INVALIDATE MEMORY CACHE
export const invalidateMemory = async (conversationId) => {

    try {
        const key = `messages-${conversationId}`;

        await redis.del(key);

        console.log("MEMORY CACHE INVALIDATED:", conversationId);

    } catch (error) {
        console.error("INVALIDATE MEMORY ERROR:", error);
        throw error;
    }
};
