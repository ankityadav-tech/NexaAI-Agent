import api from "../../utils/axios"

export const updateConversation = async (payload) => {
    try {
        const { data } = await api.post("/api/chat/update-conversation",payload)
        console.log("API Response:", data)
        return data

    } catch (error) {
        console.log("Create Conversation Error:", error.response?.data || error.message)
        return null
    }
}