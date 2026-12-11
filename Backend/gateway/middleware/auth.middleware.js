
import redis from "../../shared/redis/redis.js"

const protect = async (req, res, next) => {
    try {
        const sessionId = req.cookies?.session

        if (!sessionId) {
            return res.status(401).json({
                message: "Unauthorized"
            })
        }

        const session = await redis.get(`session-${sessionId}`)

        if (!session) {
            return res.status(401).json({
                message: "Session expired"
            })
        }

        const user = JSON.parse(session)

        if (!user.userId) {
            return res.status(401).json({
                message: "Invalid session"
            })
        }

        req.user = user

        next()

    } catch (error) {
        console.log("Protect Middleware Error:", error)

        return res.status(500).json({
            message: "Authentication error"
        })
    }
}

export default protect
