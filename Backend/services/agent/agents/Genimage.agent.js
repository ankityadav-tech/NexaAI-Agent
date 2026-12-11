
import { getModel } from '../config/llmModels.js'
import axios from "axios"
import { uploadToS3 } from '../utils/uploadToS3.js'
import { getFromS3 } from '../utils/getFromS3.js'
import { randomUUID } from "crypto"
import { checkAgentLimit } from '../config/agentLimit.js'

export const GenimageAgent = async (state) => {

    try {

        await checkAgentLimit(state.userId, "image")

        // STEP 1: Enhance user prompt
        const llm = await getModel("image")

        const res = await llm.invoke(`
You are a professional AI image prompt engineer and creative director.

USER REQUEST:
${state.prompt}

Convert the user's request into a detailed image-generation prompt.

Instructions:
- Preserve the exact concept and intention of the user.
- Describe the main subject, environment and composition.
- Specify professional lighting, camera angle and perspective.
- Include realistic textures, natural colors and fine details.
- Use cinematic composition and professional color grading where suitable.
- Choose the best artistic style based on the request.
- For photorealistic requests, describe realistic photography.
- Avoid unnecessary objects, distorted anatomy and visual clutter.
- Do not invent text, logos or watermarks.

Return ONLY the final image-generation prompt.
        `)

        const prompt = res.content?.trim()

        if (!prompt) {
            throw new Error("Image prompt generation returned empty response")
        }

        // STEP 2: Generate image
        const imageUrl =
            `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}`

        const imageRes = await axios.get(imageUrl, {
            params: {
                width: 1024,
                height: 1024,
                nologo: true
            },
            responseType: "arraybuffer",
            timeout: 180000
        })

        // STEP 3: Validate generated image
        const contentType = imageRes.headers["content-type"]

        if (!contentType?.startsWith("image/")) {
            throw new Error("Image API did not return a valid image")
        }

        const buffer = Buffer.from(imageRes.data)

        const extension = contentType
            .split(";")[0]
            .split("/")[1]

        // STEP 4: Upload image to AWS S3
        const filename = `images/${randomUUID()}.${extension}`

        const uploadedFile = await uploadToS3(
            filename,
            buffer,
            contentType
        )

        // STEP 5: Generate signed URL
        const downloadUrl = await getFromS3(uploadedFile)

        // STEP 6: Return LangGraph state
        return {
            ...state,
            aiResponse: "Your professional image has been generated successfully.",
            images: [{
                url: downloadUrl,
                prompt
            }]
        }

    } catch (error) {

        console.log("IMAGE GENERATION ERROR:", error.message)

        if (error.response?.data) {
            const data = Buffer.isBuffer(error.response.data)
                ? error.response.data.toString("utf8")
                : error.response.data

            console.log("IMAGE API STATUS:", error.response.status)
            console.log("IMAGE API ERROR:", data)
        }

        throw error
    }
}
