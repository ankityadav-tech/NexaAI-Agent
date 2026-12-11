
import axios from "axios";

export const getMessages = async (conversationId) => {
    try {

        if (!conversationId) {
            throw new Error("Conversation ID is required");
        }

        const { data } = await axios.get(
            `${process.env.CHAT_SERVICE}/get-message/${conversationId}`
        );

        if (!Array.isArray(data)) {
            throw new Error("Invalid messages response from Chat Service");
        }

        console.log("DATABASE MESSAGES:", data.length);

        return data;

    } catch (error) {

        console.error(
            "GET MESSAGES ERROR:",
            error.response?.data || error.message
        );

        throw error;
    }
};
