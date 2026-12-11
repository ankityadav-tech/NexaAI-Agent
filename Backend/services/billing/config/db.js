
import mongoose from "mongoose"

const connectDb = async () => {
    try {

        await mongoose.connect(process.env.MONGODB_URI)

        console.log("Billing Database Connected")

    } catch (error) {

        console.error("Database Connection Error:", error.message)

        throw error
    }
}

export default connectDb
