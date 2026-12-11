
import { getAuth } from "firebase-admin/auth"
import { app } from "../config/firebase.js"
import User from "../model/user.model.js"
import crypto from "crypto"
import redis from "../../../shared/redis/redis.js"


// Login
export const login = async (req, res) => {
    try {
        const { token } = req.body

        const decoded = await getAuth(app).verifyIdToken(token)

        let user = await User.findOne({
            firebaseUid: decoded.uid
        })

        if (!user) {
            user = await User.create({
                firebaseUid: decoded.uid,
                name: decoded.name,
                email: decoded.email,
                avatar: decoded.picture
            })
        }

        const sessionId = crypto.randomUUID()

        const sessionData = {
            userId: String(user._id),
            name: user.name,
            email: user.email,
            avatar: user.avatar,
            plan: user.plan,
            credits: user.credits,
            totalCredits: user.totalCredits,
            planExpiresAt: user.planExpiresAt
        }

        await redis.set(
            `session-${sessionId}`,
            JSON.stringify(sessionData),
            "EX",
            7 * 24 * 60 * 60
        )

        res.cookie("session", sessionId, {
            httpOnly: true,
            secure: true,
            sameSite: "none",
            maxAge: 7 * 24 * 60 * 60 * 1000,
            path: "/"
        })

        return res.status(200).json(user)

    } catch (error) {
        console.log("Login Error:", error)

        return res.status(500).json({
            message: `login error ${error.message}`
        })
    }
}


// Logout
export const logOut = async (req, res) => {
    try {
        const sessionId = req.cookies?.session

        if (sessionId) {
            await redis.del(`session-${sessionId}`)
        }

        res.clearCookie("session", {
            httpOnly: true,
            secure: true,
            sameSite: "none",
            path: "/"
        })

        return res.status(200).json({
            message: "logout successfully"
        })

    } catch (error) {
        console.log("Logout Error:", error)

        return res.status(500).json({
            message: `logout error ${error.message}`
        })
    }
}


// Get Current User
export const getCurrentUser = async (req, res) => {
    try {
        const sessionId = req.cookies?.session

        if (!sessionId) {
            return res.status(401).json({
                message: "No session found"
            })
        }

        const session = await redis.get(`session-${sessionId}`)

        if (!session) {
            return res.status(401).json({
                message: "Session expired"
            })
        }

        return res.status(200).json(JSON.parse(session))

    } catch (error) {
        console.log("Current User Error:", error)

        return res.status(500).json({
            message: `current user error ${error.message}`
        })
    }
}


// Update User Payment
export const updateUserPayment = async (req, res) => {
    try {
        const secret = req.headers["x-internal-secret"]
        const expectedSecret = process.env.INTERNAL_SERVICE_SECRET

        if (
            !secret ||
            !expectedSecret ||
            secret !== expectedSecret
        ) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized payment request"
            })
        }

        const { plan, credits, userId, orderId } = req.body

        if (
            !userId ||
            !orderId ||
            !plan ||
            !Number.isInteger(credits) ||
            credits <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment details"
            })
        }

        if (!["starter", "pro"].includes(plan)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan"
            })
        }

        // Add credits only once per order
        const user = await User.findOneAndUpdate(
            {
                _id: userId,
                processedPaymentIds: { $ne: orderId }
            },
            {
                $set: {
                    plan,
                    planExpiresAt: new Date(
                        Date.now() + 30 * 24 * 60 * 60 * 1000
                    )
                },
                $inc: {
                    credits,
                    totalCredits: credits
                },
                $addToSet: {
                    processedPaymentIds: orderId
                }
            },
            {
                new: true
            }
        )

        if (!user) {
            const existingUser = await User.findById(userId)

            if (!existingUser) {
                return res.status(404).json({
                    success: false,
                    message: "User not found"
                })
            }

            if (existingUser.processedPaymentIds?.includes(orderId)) {
                return res.status(200).json({
                    success: true,
                    message: "Payment already processed",
                    credits: existingUser.credits,
                    totalCredits: existingUser.totalCredits,
                    plan: existingUser.plan
                })
            }

            return res.status(400).json({
                success: false,
                message: "Unable to update user payment"
            })
        }

        // Update active Redis sessions
        const sessionKeys = await redis.keys("session-*")

        for (const key of sessionKeys) {
            const sessionData = await redis.get(key)

            if (!sessionData) continue

            const session = JSON.parse(sessionData)

            if (String(session.userId) === String(user._id)) {
                const updatedSession = {
                    ...session,
                    userId: String(user._id),
                    name: user.name,
                    email: user.email,
                    avatar: user.avatar,
                    plan: user.plan,
                    credits: user.credits,
                    totalCredits: user.totalCredits,
                    planExpiresAt: user.planExpiresAt
                }

                const ttl = await redis.ttl(key)

                if (ttl > 0) {
                    await redis.set(
                        key,
                        JSON.stringify(updatedSession),
                        "EX",
                        ttl
                    )
                }
            }
        }

        return res.status(200).json({
            success: true,
            message: "User plan and credits updated successfully",
            credits: user.credits,
            totalCredits: user.totalCredits,
            plan: user.plan
        })

    } catch (error) {
        console.log("Update User Payment Error:", error)

        return res.status(500).json({
            success: false,
            message: `update user payment error ${error.message}`
        })
    }
}


// Deduct User Credits
export const deductUserCredits = async (req, res) => {
    try {
        // Verify internal secret
        const secret = req.headers["x-internal-secret"];
        const expectedSecret = process.env.INTERNAL_SERVICE_SECRET;

        if (!secret || !expectedSecret || secret !== expectedSecret) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized request"
            });
        }

        const { userId, feature } = req.body;

        if (!userId || !feature) {
            return res.status(400).json({
                success: false,
                message: "User ID and feature are required"
            });
        }

        // Credit cost for each feature
        const creditCosts = {
            pdf: 1,
            vision: 1
        };

        const requiredCredits = creditCosts[feature];

        if (!requiredCredits) {
            return res.status(400).json({
                success: false,
                message: "Invalid feature"
            });
        }

        // Atomically check and deduct credits
        const user = await User.findOneAndUpdate(
            {
                _id: userId,
                credits: { $gte: requiredCredits }
            },
            {
                $inc: {
                    credits: -requiredCredits
                }
            },
            {
                new: true
            }
        );

        if (!user) {
            const existingUser = await User.findById(userId);

            if (!existingUser) {
                return res.status(404).json({
                    success: false,
                    message: "User not found"
                });
            }

            return res.status(400).json({
                success: false,
                message: "Insufficient credits",
                credits: existingUser.credits
            });
        }

        // Update Redis sessions
        const sessionKeys = await redis.keys("session-*");

        for (const key of sessionKeys) {
            const sessionData = await redis.get(key);

            if (!sessionData) continue;

            const session = JSON.parse(sessionData);

            if (String(session.userId) === String(user._id)) {
                const ttl = await redis.ttl(key);

                if (ttl > 0) {
                    await redis.set(
                        key,
                        JSON.stringify({
                            ...session,
                            credits: user.credits,
                            totalCredits: user.totalCredits
                        }),
                        "EX",
                        ttl
                    );
                }
            }
        }

        return res.status(200).json({
            success: true,
            message: "Credits deducted successfully",
            deductedCredits: requiredCredits,
            remainingCredits: user.credits
        });

    } catch (error) {
        console.log("Deduct Credits Error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
