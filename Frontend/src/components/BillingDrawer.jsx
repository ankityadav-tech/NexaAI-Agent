
import React, { useState } from 'react'
import { AnimatePresence, motion } from "motion/react"
import { X, Check, Zap, Crown, Sparkles } from "lucide-react"
import axios from "axios"

import { useDispatch } from 'react-redux'
import { setUserdata } from '../redux/userSlice.js'

function BillingDrawer({ open, onClose }) {

    const [loading, setLoading] = useState(false)

    const dispatch = useDispatch()

    const API_URL = import.meta.env.VITE_SERVER_URL
    const RAZORPAY_KEY = import.meta.env.VITE_RAZORPAY_KEY_ID

    const plans = [
        {
            name: "Free",
            price: "₹0",
            description: "For getting started",
            icon: Sparkles,
            features: [
                "Basic AI Chat",
                "Limited AI Messages",
                "Basic Model Access",
                "Community Support"
            ],
            button: "Current Plan",
            popular: false
        },
        {
            name: "Starter",
            price: "₹199",
            amount: 199,
            period: "/month",
            description: "For everyday productivity",
            icon: Zap,
            features: [
                "Everything in Free",
                "More AI Messages",
                "Advanced AI Models",
                "Image Generation",
                "PDF & PPT Generation"
            ],
            button: "Upgrade to Starter",
            popular: true
        },
        {
            name: "Pro",
            price: "₹499",
            amount: 499,
            period: "/month",
            description: "For power users",
            icon: Crown,
            features: [
                "Everything in Starter",
                "Higher AI Usage Limits",
                "Priority AI Models",
                "Advanced Image Generation",
                "Priority Support"
            ],
            button: "Upgrade to Pro",
            popular: false
        }
    ]


    // Refresh user data after successful payment
    const refreshUserData = async () => {

        const { data } = await axios.get(
            `${API_URL}/api/me`,
            {
                withCredentials: true
            }
        )

        const updatedUser =
            data?.userData ||
            data?.user ||
            data?.data ||
            data

        if (!updatedUser || (!updatedUser.userId && !updatedUser._id)) {
            throw new Error("Unable to fetch updated user data")
        }

        dispatch(setUserdata(updatedUser))

        return updatedUser
    }


    // Handle Razorpay Payment
    const handlePayment = async (plan) => {

        try {

            setLoading(true)

            if (!API_URL) {
                throw new Error("Server URL is missing in frontend .env")
            }

            if (!RAZORPAY_KEY) {
                throw new Error("Razorpay Key ID is missing in frontend .env")
            }

            if (!window.Razorpay) {
                throw new Error("Razorpay SDK not loaded")
            }


            // Create Razorpay Order
            const { data } = await axios.post(
                `${API_URL}/api/billing/create-order`,
                {
                    plan: plan.name.toLowerCase()
                },
                {
                    withCredentials: true
                }
            )

            if (!data.success || !data.order) {
                throw new Error(data.message || "Unable to create order")
            }


            // Razorpay Checkout Options
            const options = {

                key: RAZORPAY_KEY,

                amount: data.order.amount,

                currency: data.order.currency,

                name: "Nexa AI",

                description: `${plan.name} Subscription`,

                order_id: data.order.id,

                handler: async function (response) {

                    try {

                        // Verify Payment
                        const verifyResponse = await axios.post(
                            `${API_URL}/api/billing/verify-payment`,
                            response,
                            {
                                withCredentials: true
                            }
                        )

                        if (verifyResponse.data.success) {

                            // Fetch updated user data
                            await refreshUserData()

                            alert(
                                "Payment successful! Your plan and credits have been updated."
                            )

                            onClose()

                        } else {

                            alert("Payment verification failed.")

                        }

                    } catch (error) {

                        console.error(
                            "Payment Verification Error:",
                            error.response?.data || error.message
                        )

                        alert(
                            error.response?.data?.message ||
                            error.message ||
                            "Payment verification failed."
                        )

                    }

                },

                modal: {
                    ondismiss: function () {
                        console.log("Payment window closed")
                    }
                },

                theme: {
                    color: "#9333ea"
                }

            }


            const razorpay = new window.Razorpay(options)

            razorpay.on("payment.failed", function (response) {

                console.error("Payment Failed:", response.error)

                alert(
                    response.error.description || "Payment failed"
                )

            })

            razorpay.open()

        } catch (error) {

            console.error(
                "Payment Error:",
                error.response?.data || error.message
            )

            alert(
                error.response?.data?.message ||
                error.message ||
                "Unable to start payment"
            )

        } finally {

            setLoading(false)

        }

    }


    return (

        <AnimatePresence>

            {open && (

                <>

                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 0.5 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black z-40"
                    />

                    <motion.div
                        initial={{ x: "100%" }}
                        animate={{ x: 0 }}
                        exit={{ x: "100%" }}
                        transition={{ duration: 0.25 }}
                        className="fixed right-0 top-0 z-50 h-screen w-[400px] max-w-full bg-[#0f1117] border border-white/10 shadow-2xl flex flex-col"
                    >

                        {/* Header */}

                        <div className="flex items-center justify-between p-5 border-b border-white/10">

                            <div>

                                <div className="text-white text-lg font-semibold">
                                    Billing
                                </div>

                                <div className="text-slate-400 text-sm">
                                    Plans & Credits
                                </div>

                            </div>

                            <button
                                onClick={onClose}
                                className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center"
                            >
                                <X size={18} className="text-slate-300" />
                            </button>

                        </div>


                        {/* Plans */}

                        <div className="flex-1 overflow-y-auto p-5 space-y-4">

                            <div className="mb-5">

                                <h2 className="text-white text-xl font-semibold">
                                    Choose your plan
                                </h2>

                                <p className="text-slate-400 text-sm mt-1">
                                    Upgrade your experience with Nexa AI.
                                </p>

                            </div>


                            {plans.map((plan, index) => {

                                const Icon = plan.icon

                                return (

                                    <motion.div
                                        key={plan.name}
                                        initial={{ opacity: 0, y: 15 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: index * 0.08 }}
                                        className={`relative rounded-xl border p-5 ${
                                            plan.popular
                                                ? "border-purple-500 bg-purple-500/5"
                                                : "border-white/10 bg-white/[0.02]"
                                        }`}
                                    >

                                        {plan.popular && (

                                            <span className="absolute -top-3 right-4 bg-purple-600 text-white text-xs px-3 py-1 rounded-full">
                                                Most Popular
                                            </span>

                                        )}


                                        <div className="flex items-center gap-3">

                                            <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center">

                                                <Icon
                                                    size={20}
                                                    className="text-purple-400"
                                                />

                                            </div>

                                            <div>

                                                <h3 className="text-white font-semibold">
                                                    {plan.name}
                                                </h3>

                                                <p className="text-slate-400 text-xs">
                                                    {plan.description}
                                                </p>

                                            </div>

                                        </div>


                                        <div className="flex items-baseline mt-4">

                                            <span className="text-white text-3xl font-bold">
                                                {plan.price}
                                            </span>

                                            {plan.period && (

                                                <span className="text-slate-400 text-sm ml-1">
                                                    {plan.period}
                                                </span>

                                            )}

                                        </div>


                                        <div className="mt-5 space-y-3">

                                            {plan.features.map((feature) => (

                                                <div
                                                    key={feature}
                                                    className="flex items-center gap-2 text-sm text-slate-300"
                                                >

                                                    <Check
                                                        size={16}
                                                        className="text-green-400 shrink-0"
                                                    />

                                                    {feature}

                                                </div>

                                            ))}

                                        </div>


                                        <button
                                            onClick={() => handlePayment(plan)}
                                            disabled={plan.name === "Free" || loading}
                                            className={`w-full mt-6 py-2.5 rounded-lg text-sm font-medium transition ${
                                                plan.popular
                                                    ? "bg-purple-600 hover:bg-purple-700 text-white"
                                                    : plan.name === "Free"
                                                        ? "bg-white/5 text-slate-500 cursor-not-allowed"
                                                        : "bg-white/10 hover:bg-white/15 text-white"
                                            }`}
                                        >

                                            {loading
                                                ? "Processing..."
                                                : plan.button
                                            }

                                        </button>

                                    </motion.div>

                                )

                            })}


                            <p className="text-center text-xs text-slate-500 pb-3">
                                You can change your plan anytime.
                            </p>

                        </div>

                    </motion.div>

                </>

            )}

        </AnimatePresence>

    )

}

export default BillingDrawer
