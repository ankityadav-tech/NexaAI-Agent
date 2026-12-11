
import express from "express"
import {
    verifyPayment,
    createOrder
} from "../controllers/billing.controller.js"

const router = express.Router()

router.post("/create-order", createOrder)
router.post("/verify-payment", verifyPayment)

export default router
