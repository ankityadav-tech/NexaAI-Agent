import api from "../../utils/axios";

const getCurrentUser = async () => {
    try {
        const { data } = await api.get("/api/me");

        console.log("Current User:", data);

        return data;

    } catch (error) {
        console.log("User Error:", error.response?.data || error.message);
        return null;
    }
};

export default getCurrentUser;