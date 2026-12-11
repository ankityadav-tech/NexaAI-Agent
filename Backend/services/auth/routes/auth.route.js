
import express from "express";

import {
    login,
    logOut,
    getCurrentUser,
    updateUserPayment,
    deductUserCredits
} from "../controller/auth.controller.js";

const router = express.Router();

router.post("/login", login);
router.get("/logout", logOut);
router.get("/me", getCurrentUser);
router.post("/update-plan", updateUserPayment);

// Deduct credits
router.post("/deduct-credits", deductUserCredits);

export default router;
