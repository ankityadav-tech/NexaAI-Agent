
export const deductCredits = async (userId, feature) => {

    try {
        if (!userId) {
            throw new Error("User ID is required");
        }

        const response = await fetch(
            `${process.env.AUTH_SERVICE}/deduct-credits`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-internal-secret": process.env.INTERNAL_SERVICE_SECRET
                },
                body: JSON.stringify({
                    userId,
                    feature
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Credit deduction failed");
        }

        return data;

    } catch (error) {
        console.error("Deduct Credits Error:", error.message);
        throw error;
    }
};
