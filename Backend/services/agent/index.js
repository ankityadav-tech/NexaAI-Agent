
import "dotenv/config";
import express from "express";
import connectDb from "./config/db.js";
import router from "./routes/agent.route.js";
import redis from "../../shared/redis/redis.js";

const port = process.env.PORT || 8003;

const app = express();

app.use(express.json());

app.use("/", router);

// Global error handler
app.use((err, req, res, next) => {
    console.error("AGENT GLOBAL ERROR:", err);

    if (res.headersSent) {
        return next(err);
    }

    if (err.status) {
        return res.status(err.status).json(
            err.data || {
                success: false,
                message: err.message
            }
        );
    }

    return res.status(500).json({
        success: false,
        message: "Agent internal server error",
        error: err.message
    });
});

app.get("/", (req, res) => {
    res.json({
        message: "Hello from Agent"
    });
});

app.listen(port, async () => {
    console.log(`Agent started at ${port}`);



    try {
        const result = await redis.ping();
        console.log("REDIS PING:", result);
    } catch (error) {
        console.error("REDIS TEST ERROR:", error);
    }

    connectDb();
});
