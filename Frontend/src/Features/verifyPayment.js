import axios from "axios"

const API = "http://localhost:8000/api/billing"

export const verifyPayment = async (sessionId) => {
    try {
        const res = await axios.post(
            `${API}/verify-payment`,
            { sessionId },
            { withCredentials: true }
        )

        return res.data

    } catch (error) {
        console.log("Payment Verification Error:", error)
        throw error
    }
}