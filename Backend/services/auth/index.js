import express from "express"
import dotenv from "dotenv"
import connectDb from "./config/db.js"
import router from "./routes/auth.route.js"
import cookieParser from "cookie-parser"

dotenv.config()

const port = process.env.PORT || 8001

const app = express()

app.use(express.json())
app.use(cookieParser())

app.use("/", router)

app.get("/", (req, res) => {
    res.json({ message: "hello from auth" })
})

const startServer = async () => {
    try {
        await connectDb()

        app.listen(port, () => {
            console.log(`Auth started at ${port}`)
        })

    } catch (error) {
        console.log("Auth Server Error:", error)
    }
}

startServer()