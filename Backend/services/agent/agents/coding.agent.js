
import { checkAgentLimit } from "../config/agentLimit.js";
import { getModel } from "../config/llmModels.js";
import { jsonrepair } from "jsonrepair";

export const codingAgent = async (state, config = {}) => {
    try {

        await checkAgentLimit(state.userId,"coding")



        const intentLlm = await getModel("intent");
        const llm = await getModel("coding");

        // STEP 1: Identify user intent
        const intentRes = await intentLlm.invoke(`
            You are an intent classifier.

            Return ONLY ONE of these exact values:

            CODE_GENERATION
            CODE_REVIEW
            CODE_EXPLANATION
            DEBUGGING
            OPTIMIZATION
            CONVERSATION
            DOCUMENTATION

            User Request:
            ${state.prompt}
        `);

        const intent = String(intentRes.content)
            .trim()
            .replace(/\s+/g, "_")
            .toUpperCase();

        console.log("CODING AGENT INTENT:", intent);

        // STEP 2: CODE GENERATION
        if (intent === "CODE_GENERATION") {
            const prompt = `
You are NexaAI, an advanced AI Software Engineering Assistant.

Generate complete project files according to the user's request.

Rules:
- Generate clean, modern, production-quality code.
- Include all necessary imports and exports.
- Use meaningful filenames.
- Follow the user's existing technology requirements.
- Do not invent libraries or APIs.
- Return valid JSON only.
- Do not use Markdown code fences.
- Escape all special characters inside JSON strings.
- Do not add explanations outside JSON.
- Never truncate the response.
- Ensure every file has complete source code.
- For React projects, generate App.jsx, index.js, and style.css when needed.
- Include package.json when project dependencies are required.
- Use relative file paths for project files.
- Ensure React projects have a valid entry point.
- For plain HTML projects, generate index.html, style.css, and script.js when needed.

Required JSON format:

{
    "files": [
        {
            "name": "filename",
            "content": "complete source code"
        }
    ]
}

User Request:
${state.prompt}
`;

            // Keep complete JSON generation before parsing.
            const res = await llm.invoke(prompt);

            console.log(
                "Finish Reason:",
                res.response_metadata?.finish_reason
            );

            const rawContent = typeof res.content === "string"
                ? res.content
                : Array.isArray(res.content)
                    ? res.content.map(item =>
                        typeof item === "string"
                            ? item
                            : item?.text || ""
                    ).join("")
                    : "";

            console.log("Response Length:", rawContent.length);

            // Remove Markdown code fences
            const jsonContent = rawContent
                .replace(/```json/gi, "")
                .replace(/```/g, "")
                .trim();

            let data;

            try {
                // Repair malformed JSON before parsing
                data = JSON.parse(jsonrepair(jsonContent));

            } catch (error) {
                console.error("JSON PARSE ERROR:", error.message);

                console.error(
                    "MODEL FINISH REASON:",
                    res.response_metadata?.finish_reason
                );

                console.error("RAW AI RESPONSE:", rawContent);

                return {
                    ...state,
                    aiResponse:
                        "Code generation failed. The AI returned incomplete or invalid JSON. Please try again.",
                    artifacts: []
                };
            }

            if (!Array.isArray(data.files)) {
                throw new Error(
                    "Invalid response: files array is missing."
                );
            }

            if (data.files.length === 0) {
                throw new Error(
                    "Code generation returned an empty files array."
                );
            }

            // Validate generated files
            const validFiles = data.files.filter(file =>
                file &&
                typeof file.name === "string" &&
                typeof file.content === "string"
            );

            if (validFiles.length === 0) {
                throw new Error(
                    "No valid project files were generated."
                );
            }

            console.log(
                "GENERATED ARTIFACT FILES:",
                JSON.stringify(validFiles, null, 2)
            );

            const artifacts = [
                {
                    id: Date.now(),
                    type: "Project",
                    title: state.prompt,
                    files: validFiles
                }
            ];

            console.log(
                "FINAL ARTIFACTS:",
                JSON.stringify(artifacts, null, 2)
            );

            return {
                ...state,
                aiResponse: "Code generated successfully.",
                artifacts
            };
        }

        // STEP 3: OTHER INTENTS
        const prompt = `
The user's intent is:

${intent}

Return Markdown only.

Never generate project files.

Use headings like:

# Overview

## Explanation

## Problems

## Improvement

## Best Practices

## Optimized Code (if needed)

User Request:
${state.prompt}
`;

        // Stream model output and collect the complete response.
        let aiResponse = "";

        const stream = await llm.stream(prompt, config);

        for await (const chunk of stream) {
            const content = chunk?.content;

            if (typeof content === "string") {
                aiResponse += content;
            } else if (Array.isArray(content)) {
                aiResponse += content.map(item => {
                    if (typeof item === "string") {
                        return item;
                    }

                    if (item?.type === "text") {
                        return item.text || "";
                    }

                    return "";
                }).join("");
            }
        }

        if (!aiResponse.trim()) {
            throw new Error(
                "Coding model returned an empty response."
            );
        }

        return {
            ...state,
            aiResponse: aiResponse.trim(),
            artifacts: []
        };

    } catch (error) {
        console.error("CODING AGENT ERROR:", error);

        throw error;
    }
};
