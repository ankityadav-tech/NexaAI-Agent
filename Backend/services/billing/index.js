
import express from "express"
import dotenv from "dotenv"
import connectDb from "./config/db.js"
import router from "./routes/billing.route.js"

dotenv.config()

const port = process.env.PORT || 8004

const app = express()

app.use(express.json())

// Changed this line
app.use("/", router)

app.get("/", (req, res) => {
    res.json({
        message: "hello from billing"
    })
})

const startServer = async () => {
    try {
        await connectDb()

        app.listen(port, () => {
            console.log(`Billing started at ${port}`)
        })

    } catch (error) {
        console.error("Billing server error:", error)
    }
}

startServer()
