
import Conversation from "../models/conversation.model.js";
import Message from "../models/message.model.js";

export const createConverstaion = async (req, res) => {
    try {

        const userId = req.headers["x-user-id"];

        const conversation = await Conversation.create({
            userId: userId
        });

        return res.status(200).json(conversation);

    } catch (error) {

        console.error("CREATE CONVERSATION ERROR:", error.message);

        return res.status(500).json({
            message: "Create conversation error",
            error: error.message
        });
    }
};


export const getConverstaions = async (req, res) => {
    try {

        const userId = req.headers["x-user-id"];

        const conversations = await Conversation.find({
            userId: userId
        }).sort({ updatedAt: -1 });

        return res.status(200).json(conversations);

    } catch (error) {

        console.error("GET CONVERSATIONS ERROR:", error.message);

        return res.status(500).json({
            message: "Get conversation error",
            error: error.message
        });
    }
};


export const updateConverstaion = async (req, res) => {
    try {

        const { id, title } = req.body;

        const conversation = await Conversation.findByIdAndUpdate(
            id,
            { title },
            { new: true }
        );

        if (!conversation) {
            return res.status(404).json({
                message: "Conversation not found"
            });
        }

        return res.status(200).json(conversation);

    } catch (error) {

        console.error("UPDATE CONVERSATION ERROR:", error.message);

        return res.status(500).json({
            message: "Update conversation error",
            error: error.message
        });
    }
};


// Save Message
export const saveMeassage = async (req, res) => {
    try {

        const {
            conversationId,
            role,
            content,
            images,
            artifacts
        } = req.body;

        if (!conversationId || !role || !content) {
            return res.status(400).json({
                message: "ConversationId, role and content are required"
            });
        }

        const message = await Message.create({
            conversationId,
            content,
            role,
            images,
            artifacts
        });

        console.log(
            "SAVED MESSAGE:",
            JSON.stringify(message, null, 2)
        );

        console.log("SAVED ARTIFACTS:", message.artifacts);

        // Update conversation timestamp
        await Conversation.findByIdAndUpdate(conversationId, {
            updatedAt: new Date()
        });

        return res.status(200).json(message);

    } catch (error) {

        console.error("SAVE MESSAGE ERROR:", error.message);

        return res.status(500).json({
            message: "Save message error",
            error: error.message
        });
    }
};


// Get Complete Conversation Messages
export const getMessage = async (req, res) => {
    try {

        const { conversationId } = req.params;

        const messages = await Message.find({
            conversationId
        }).sort({ createdAt: 1, _id: 1 });

        console.log(
            "FETCHED MESSAGES:",
            JSON.stringify(messages, null, 2)
        );

        return res.status(200).json(messages);

    } catch (error) {

        console.error("GET MESSAGE ERROR:", error.message);

        return res.status(500).json({
            message: "Get message error",
            error: error.message
        });
    }
};
