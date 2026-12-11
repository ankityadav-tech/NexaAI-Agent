
import mongoose from "mongoose"

const userSchema = new mongoose.Schema({

    firebaseUid: {
        type: String,
        unique: true
    },

    name: String,

    email: String,

    avatar: String,

    plan: {
        type: String,
        enum: ["free", "starter", "pro"],
        default: "free"
    },

    credits: {
        type: Number,
        default: 500
    },

    totalCredits: {
        type: Number,
        default: 500
    },

    planExpiresAt: {
        type: Date,
        default: null
    },

    processedPaymentIds: {
        type: [String],
        default: []
    }

}, {
    timestamps: true
})

const User = mongoose.model("User", userSchema)

export default User
