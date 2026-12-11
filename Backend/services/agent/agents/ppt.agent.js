
import { getModel } from "../config/llmModels.js";
import { generatePpt } from "../utils/generatePpt.js";
import { uploadToS3 } from "../utils/uploadToS3.js";
import { getFromS3 } from "../utils/getFromS3.js";
import { checkAgentLimit } from "../config/agentLimit.js";

export const pptAgent = async (state) => {

    try {

        // Rate limit: 5 requests per minute
        await checkAgentLimit(state.userId, "ppt");

        const llm = await getModel("ppt");

        const prompt = `
You are an expert AI presentation designer and professional PowerPoint content creator, similar to ChatGPT.

Your task is to create a professional, visually engaging, informative and well-structured PowerPoint presentation.

USER REQUEST:
${state.prompt}

PRESENTATION LENGTH:
- Create exactly 6 slides by default.
- If the user explicitly requests a different number of slides, follow that number.

SLIDE STRUCTURE:

Slide 1: Introduction and Title
Slide 2: Background and Basic Concepts
Slide 3: Main Concepts and Features
Slide 4: Detailed Explanation and Examples
Slide 5: Applications, Benefits and Challenges
Slide 6: Conclusion and Key Takeaways

CONTENT QUALITY:
- Use simple, professional English.
- Keep content concise and informative.
- Include 3-5 meaningful points per slide.
- Avoid long paragraphs.
- Include practical examples.
- Avoid unnecessary repetition.
- Never invent facts or statistics.

DESIGN:
- Give every slide a meaningful title and subtitle.
- Suggest suitable images, diagrams and charts.
- Maintain a consistent professional theme.
- Avoid overcrowded slides.

JSON OUTPUT RULES:
- Return ONLY valid JSON.
- Do not return Markdown or code fences.
- Use double quotes for all keys and string values.
- Do not include trailing commas.
- Do not include text outside JSON.

REQUIRED JSON STRUCTURE:

{
  "title": "Presentation Title",
  "subtitle": "Presentation Subtitle",
  "theme": {
    "name": "Modern Professional",
    "primaryColor": "2563EB",
    "secondaryColor": "0F172A",
    "backgroundColor": "FFFFFF",
    "fontStyle": "Aptos"
  },
  "slides": [
    {
      "slideNumber": 1,
      "title": "Slide Title",
      "subtitle": "Slide Subtitle",
      "content": [
        "First important point",
        "Second important point",
        "Third important point"
      ],
      "visualSuggestion": "Describe a suitable visual",
      "layout": "Describe the recommended layout"
    }
  ]
}

Generate exactly the requested number of slides.

Return only valid JSON.
`;

        // STEP 1: Generate AI presentation content
        const res = await llm.invoke(prompt);

        const rawContent = typeof res.content === "string"
            ? res.content
            : res.content.map(item => item.text || "").join("\n");

        if (!rawContent.trim()) {
            throw new Error("PPT content is empty");
        }

        // STEP 2: Parse JSON
        const cleanedContent = rawContent
            .replace(/^```json\s*/i, "")
            .replace(/^```\s*/i, "")
            .replace(/\s*```$/i, "")
            .trim();

        const data = JSON.parse(cleanedContent);

        // STEP 3: Validate presentation
        if (
            !data.title ||
            !data.subtitle ||
            !Array.isArray(data.slides) ||
            data.slides.length === 0
        ) {
            throw new Error("Invalid presentation JSON structure");
        }

        // STEP 4: Generate actual PPTX
        const ppt = await generatePpt(data);

        const pptBuffer = await ppt.write({
            outputType: "nodebuffer"
        });

        if (!pptBuffer || !pptBuffer.length) {
            throw new Error("PPT file generation failed");
        }

        // STEP 5: Upload PPT to S3
        const filename = `ppt-${Date.now()}.pptx`;

        await uploadToS3(
            filename,
            pptBuffer,
            "application/vnd.openxmlformats-officedocument.presentationml.presentation"
        );

        // STEP 6: Generate download URL
        const downloadUrl = await getFromS3(filename, 24 * 60 * 60);

        // STEP 7: Return download link
        return {
            ...state,

            aiResponse: `# PowerPoint Generated Successfully

**${data.title}**

**Total Slides:** ${data.slides.length}

[Download PowerPoint](${downloadUrl})

Link expires in 24 hours.`
        };

    } catch (error) {

        console.error("PPT AGENT ERROR:", error);

        // Pass rate-limit errors to global error handler
        if (error.status === 429) {
            throw error;
        }

        return {
            ...state,
            aiResponse: "Failed to generate presentation"
        };
    }
};
