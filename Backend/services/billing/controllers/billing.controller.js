
import crypto from "crypto"
import axios from "axios"

import { PLANS } from "../config/plan.js"
import razorpay from "../config/razorpay.js"
import Payment from "../models/payment.model.js"


// Create Razorpay Order
export const createOrder = async (req, res) => {
    try {
        const { plan } = req.body
        const userId = req.headers["x-user-id"]

        const selectedPlan = PLANS[plan?.toLowerCase()]

        if (!userId) {
            return res.status(401).json({
                message: "User not authenticated"
            })
        }

        if (!selectedPlan || selectedPlan.amount <= 0) {
            return res.status(400).json({
                message: "Invalid plan"
            })
        }

        const order = await razorpay.orders.create({
            amount: selectedPlan.amount * 100,
            currency: "INR",
            receipt: `receipt-${Date.now()}`
        })

        await Payment.create({
            userId,
            orderId: order.id,
            plan: selectedPlan.id,
            amount: selectedPlan.amount,
            credits: selectedPlan.credits,
            currency: order.currency,
            status: "created"
        })

        return res.status(200).json({
            success: true,
            order,
            plan: selectedPlan
        })

    } catch (error) {
        console.error("Create Order Error:", error.response?.data || error.message)

        return res.status(500).json({
            success: false,
            message: "Unable to create order"
        })
    }
}


// Verify Razorpay Payment
export const verifyPayment = async (req, res) => {
    try {
        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature
        } = req.body

        const userId = req.headers["x-user-id"]

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "User not authenticated"
            })
        }

        if (
            !razorpay_order_id ||
            !razorpay_payment_id ||
            !razorpay_signature
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment details missing"
            })
        }

        const payment = await Payment.findOne({
            orderId: razorpay_order_id,
            userId
        })

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Payment not found"
            })
        }

        if (payment.status === "paid") {
            return res.status(200).json({
                success: true,
                message: "Payment already verified"
            })
        }

        // Verify Razorpay signature
        const generatedSignature = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(`${razorpay_order_id}|${razorpay_payment_id}`)
            .digest("hex")

        const signatureBuffer = Buffer.from(generatedSignature, "hex")
        const receivedSignatureBuffer = Buffer.from(razorpay_signature, "hex")

        if (
            signatureBuffer.length !== receivedSignatureBuffer.length ||
            !crypto.timingSafeEqual(
                signatureBuffer,
                receivedSignatureBuffer
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment signature"
            })
        }

        // Fetch payment from Razorpay
        const razorpayPayment = await razorpay.payments.fetch(
            razorpay_payment_id
        )

        if (
            razorpayPayment.order_id !== razorpay_order_id ||
            razorpayPayment.status !== "captured" ||
            razorpayPayment.amount !== payment.amount * 100 ||
            razorpayPayment.currency !== payment.currency
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment details do not match"
            })
        }

        // Update Auth Service
        const authResponse = await axios.post(
            `${process.env.AUTH_SERVICE}/api/auth/update-plan`,
            {
                userId: payment.userId,
                plan: payment.plan,
                credits: payment.credits,
                orderId: payment.orderId
            },
            {
                headers: {
                    "x-internal-secret": process.env.INTERNAL_SERVICE_SECRET
                }
            }
        )

        if (!authResponse.data?.success) {
            throw new Error(
                authResponse.data?.message || "Credits update failed"
            )
        }

        // Mark payment paid only after Auth succeeds
        payment.status = "paid"
        payment.paymentId = razorpay_payment_id

        await payment.save()

        return res.status(200).json({
            success: true,
            message: "Payment verified successfully",
            credits: authResponse.data.credits,
            totalCredits: authResponse.data.totalCredits,
            plan: authResponse.data.plan
        })

    } catch (error) {
        console.error(
            "Verify Payment Error:",
            error.response?.data || error.message
        )

        return res.status(500).json({
            success: false,
            message: error.response?.data?.message || error.message || "Payment verification failed"
        })
    }
}
