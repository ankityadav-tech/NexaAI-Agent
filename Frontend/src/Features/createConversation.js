import api from "../../utils/axios"

export const createConversation = async () => {
    try {
        const { data } = await api.get("/api/chat/create-conversation")
        console.log("API Response:", data)
        return data

    } catch (error) {
        console.log("Create Conversation Error:", error.response?.data || error.message)
        return null
    }
}