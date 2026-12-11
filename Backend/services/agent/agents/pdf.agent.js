
import { checkAgentLimit } from "../config/agentLimit.js";
import { getModel } from "../config/llmModels.js";
import { generatePdf } from "../utils/generatePdf.js";
import { getFromS3 } from "../utils/getFromS3.js";
import { uploadToS3 } from "../utils/uploadToS3.js";

export const pdfAgent = async (state) => {
    try {
        await checkAgentLimit(state.userId, "pdf");

        const llm = await getModel("pdf");

        const prompt = `
You are an advanced AI PDF document creation assistant.

USER REQUEST:
${state.prompt}

Create a detailed, professional and easy-to-understand document.

Requirements:
- Return the complete document in Markdown.
- Use # for the main title.
- Use ## and ### for headings.
- Use **bold** for important terms.
- Use bullet points and numbered lists.
- Use Markdown tables wherever useful.
- Include examples and explanations.
- Use simple English.
- Include an introduction and conclusion.
- Do not return JSON.
- Return only the document content.
`;

        // STEP 1: Generate Markdown content
        const res = await llm.invoke(prompt);

        const content = typeof res.content === "string"
            ? res.content
            : res.content.map(item => item.text || "").join("\n");

        if (!content.trim()) {
            throw new Error("PDF content is empty");
        }

        // STEP 2: Convert Markdown into PDF buffer
        const pdfBuffer = await generatePdf(content);

        if (!pdfBuffer) {
            throw new Error("PDF generation returned empty buffer");
        }

        // STEP 3: Upload PDF to S3
        const filename = `pdf-${Date.now()}.pdf`;

        await uploadToS3(
            filename,
            pdfBuffer,
            "application/pdf"
        );

        // STEP 4: Generate download URL
        const downloadUrl = await getFromS3(filename, 600);

        // STEP 5: Return PDF download link
        return {
            ...state,
            aiResponse: `# PDF Generated Successfully

**${filename}**

[Download PDF](${downloadUrl})

Link expires in 10 minutes.`
        };

    } catch (error) {
        console.error("PDF AGENT ERROR:", error);

        // Pass rate-limit errors to the global error handler
        if (error.status === 429) {
            throw error;
        }

        return {
            ...state,
            aiResponse: "Failed to generate PDF"
        };
    }
};
