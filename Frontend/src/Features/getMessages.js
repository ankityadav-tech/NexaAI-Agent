
import api from "../../utils/axios";

async function getMessages(id) {
    try {
        const { data } = await api.get(
            `/api/chat/get-message/${id}`
        );

        console.log("GET MESSAGES:", data);

        return data;

    } catch (error) {
        console.error(
            "Get Messages Error:",
            error.response?.data || error.message
        );

        return [];
    }
}

export default getMessages;
