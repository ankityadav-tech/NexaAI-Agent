
import express from "express"
import dotenv from "dotenv"
import proxy from "express-http-proxy"
import cors from "cors"
import cookieParser from "cookie-parser"
import protect from "./middleware/auth.middleware.js"
import { getCurrentUser } from "./controllers/user.controller.js"
import { proxyWithHeader } from "./utils/proxyWithHeader.js"
import morgan from "morgan"

dotenv.config()

const port = process.env.PORT || 8000

const app = express()

const allowedOrigins = [
    "http://localhost:5173",
    "https://nexa-ai-agent-puce.vercel.app"
]

app.use(cors({
    origin: allowedOrigins,
    credentials: true
}))

app.use(morgan("dev"))

app.use(express.json())
app.use(cookieParser())

// Check service URLs
const requiredServices = [
    "AUTH_SERVICE",
    "CHAT_SERVICE",
    "AGENT_SERVICE",
    "BILLING_SERVICE"
]

for (const service of requiredServices) {
    if (!process.env[service]) {
        throw new Error(`${service} is missing in Gateway .env`)
    }
}

// Auth Service
app.use("/api/auth", proxy(process.env.AUTH_SERVICE))

// Chat Service
app.use(
    "/api/chat",
    protect,
    proxyWithHeader(process.env.CHAT_SERVICE)
)

// Billing Service
app.use(
    "/api/billing",
    protect,
    proxyWithHeader(process.env.BILLING_SERVICE)
)

// Agent Service
app.use(
    "/api/agent",
    protect,
    proxyWithHeader(process.env.AGENT_SERVICE)
)

// Current User
app.get("/api/me", protect, getCurrentUser)

app.get("/", (req, res) => {
    res.json({
        message: "hello from gateway"
    })
})

app.listen(port, () => {
    console.log(`Gateway started at ${port}`)
})
