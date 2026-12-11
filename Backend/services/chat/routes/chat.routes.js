
import express from "express";

import {
    createConverstaion,
    getConverstaions,
    saveMeassage,
    updateConverstaion,
    getMessage
} from "../controller/chat.controller.js";

const router = express.Router();

// Create conversation
router.get("/create-conversation", createConverstaion);

// Get all conversations
router.get("/get-conversation", getConverstaions);

// Update conversation title
router.post("/update-conversation", updateConverstaion);

// Save message
router.post("/save-message", saveMeassage);

// Get complete conversation messages
router.get("/get-message/:conversationId", getMessage);

export default router;
