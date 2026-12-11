
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { getModel } from "../config/llmModels.js";
import fs from "fs";
import { checkAgentLimit } from "../config/agentLimit.js";

export const imageAnalyzer = async (state) => {

    try {
        await checkAgentLimit(state.userId, "imageAnalyzer");

        const llm = await getModel("imageAnalyzer");

        const imageBuffer = fs.readFileSync(state.file.path);
        const base64Image = imageBuffer.toString("base64");

        const messages = [

            new SystemMessage(
                `You are NexaAi Image Analyzer Agent.

                Rules:
                - Analyze only the uploaded image.
                - Answer the user's question accurately.
                - If text exists in the image, extract it.
                - If charts or tables exist, explain them.
                - Use Markdown when helpful.
                - Do not hallucinate.`
            ),

            new HumanMessage({
                content: [
                    {
                        type: "text",
                        text: state.prompt || "Analyze the image"
                    },
                    {
                        type: "image_url",
                        image_url: {
                            url: `data:${state.file.mimetype};base64,${base64Image}`
                        }
                    }
                ]
            })

        ];

        const response = await llm.invoke(messages);

        return {
            ...state,
            aiResponse: response.content
        };

    } catch (error) {

        console.error("IMAGE ANALYZER ERROR:", error);

        // Pass rate-limit errors to the global error handler
        if (error.status === 429) {
            throw error;
        }

        return {
            ...state,
            aiResponse: "Failed to analyze file"
        };

    } finally {

        if (state.file?.path && fs.existsSync(state.file.path)) {
            fs.unlinkSync(state.file.path);
        }

    }

};
