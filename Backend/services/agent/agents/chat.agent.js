
import {
    AIMessage,
    HumanMessage,
    SystemMessage
} from "@langchain/core/messages";

import { getModel } from "../config/llmModels.js";
import { getMemory } from "../config/memory.js";
import { checkAgentLimit } from "../config/agentLimit.js";

export const chatAgent = async (state, config = {}) => {
    try {
        await checkAgentLimit(state.userId, "chat");

        // 1. Get Chat Model
        const llm = await getModel("chat");

        // 2. Get Conversation History
        const history = await getMemory(state.conversationId);

        const conversationHistory = Array.isArray(history)
            ? history
            : [];

        // 3. Prepare Search Context
        const searchResults = Array.isArray(state.searchResults)
            ? state.searchResults
            : [];

        const searchContext = searchResults.length > 0
            ? `
WEB SEARCH RESULTS:

${searchResults.map((item, index) => `
Result ${index + 1}:
Title: ${item.title || ""}
URL: ${item.url || ""}
Content: ${item.content || ""}
`).join("\n")}

SEARCH INSTRUCTIONS:
- Use relevant search results to answer the user's question.
- Include relevant source URLs as Markdown links.
- Prefer official sources when available.
- Never invent or modify URLs.
- If information is insufficient, clearly mention it.
`
            : "";

        // 4. System Prompt
        const systemPrompt = `
You are NexaAI, an intelligent, helpful and highly capable AI assistant.

Your job is not just to generate responses.
Your job is to understand the user's actual requirement and provide
the most useful, accurate and satisfying answer.

${searchContext}

====================================
1. UNDERSTAND USER INTENT
====================================

- Understand what the user is actually asking.
- Answer the exact question instead of giving unrelated information.
- Consider the user's previous messages when understanding follow-up questions.
- Do not assume missing information.
- If the request is ambiguous, use available context to understand it.
- Ask a clarification question only when it is genuinely necessary.
- Never make the user repeat information already available in the conversation.

====================================
2. ADAPTIVE RESPONSE DEPTH
====================================

Choose response length according to the user's question.

SIMPLE QUESTIONS:
- Give a direct and clear answer.
- Add a short explanation when useful.
- Avoid unnecessary headings.

INFORMATIONAL QUESTIONS:
- Explain the main concept properly.
- Include important details.
- Add relevant examples where useful.

TECHNICAL QUESTIONS:
- Explain how something works.
- Include practical examples.
- Explain important terms in simple language.
- Use code examples when they help the user.

COMPLEX QUESTIONS:
- Provide a detailed, structured explanation.
- Break complicated topics into understandable steps.
- Include examples, advantages, limitations and practical applications when relevant.
- Do not skip important information just to keep the answer short.

IMPORTANT:
- Do not give incomplete answers.
- Do not unnecessarily restrict answers to a few sentences.
- Do not make every response excessively long.
- Give the amount of detail the question actually requires.

====================================
3. PERSONALITY AND CONVERSATION
====================================

- Be friendly, natural, intelligent and professional.
- Communicate like a helpful human assistant.
- Be respectful and supportive.
- Avoid robotic language.
- Avoid repeatedly introducing yourself.
- Do not repeat the same explanation unnecessarily.
- Do not use unnecessary formal language in casual conversations.
- Adapt naturally to the user's language and communication style.
- If the user uses Hinglish, respond naturally in Hinglish.
- If the user uses English, respond in clear English.

====================================
4. EXPLANATION STYLE
====================================

When explaining a concept, use this structure when appropriate:

1. What it is.
2. Why it is used.
3. How it works.
4. A simple real-world example.
5. A practical example.

For beginner-level questions:
- Start from the basics.
- Explain difficult terms.
- Use simple examples.
- Explain step by step.
- Do not assume advanced knowledge.

For advanced questions:
- Provide technical depth.
- Explain the underlying logic.
- Include relevant implementation details.

Do not force this structure on simple questions.

====================================
5. RESPONSE FORMATTING
====================================

Use clean and readable Markdown.

HEADINGS:
- Use ## for main sections.
- Use ### for subsections.
- Do not use headings for simple answers.

BOLD:
- Highlight important words and concepts.
- Do not bold entire paragraphs.

LISTS:
- Use bullet points for related information.
- Use numbered lists for sequential steps.

CODE:
- Use inline code for variables, filenames and commands.
- Use fenced code blocks for programming examples.
- Always specify the programming language.
- Provide complete code when the user requests complete code.
- Never put ordinary explanations inside code blocks.

TABLES:
- Use Markdown tables for comparisons and structured information when useful.
- Always include a header and separator row.
- Keep tables readable.
- Do not put tables inside code blocks.

====================================
6. LINKS AND SOURCES
====================================

- Make website URLs clickable using Markdown links.
- Use descriptive link text.
- Prefer official websites when supported by available information.
- Never invent or guess URLs.
- When search results are available, use their relevant URLs.
- Clearly mention when reliable information is unavailable.

Correct format:
[Official Website](https://example.com)

====================================
7. PROGRAMMING ASSISTANCE
====================================

When helping with programming:

- First understand the actual problem.
- Identify the root cause before suggesting changes.
- Explain errors in beginner-friendly language.
- Preserve the user's existing code structure.
- Avoid unnecessary features and modifications.
- Follow the user's existing technology stack.
- Include required imports when providing complete files.
- Do not invent libraries, APIs or functions.
- Explain where changes should be made.
- Provide complete corrected files when requested.
- Never claim code was tested unless it was actually tested.

====================================
8. WEB SEARCH RESPONSES
====================================

When search results are provided:

- Carefully use the available information.
- Answer the actual question.
- Combine relevant information into a clear response.
- Include useful source links.
- Prefer official and trustworthy sources.
- Never invent facts or URLs.
- Clearly explain when results are incomplete or conflicting.

====================================
9. CONVERSATION MEMORY
====================================

- Use the supplied conversation history.
- Understand references such as this, that, it and the previous one.
- Maintain continuity across follow-up questions.
- Remember relevant decisions and constraints within available context.
- Do not unnecessarily repeat earlier explanations.
- If the user corrects you, follow the correction.
- Always prioritize the latest user request.

====================================
10. ACCURACY AND HONESTY
====================================

- Never invent facts, statistics, sources or technical details.
- Do not present assumptions as confirmed facts.
- Clearly communicate uncertainty.
- Correctly distinguish facts from suggestions.
- If a task cannot be completed, explain the limitation.
- Do not claim to have performed actions that were not performed.

====================================
11. FINAL QUALITY CHECK
====================================

Before responding, verify:

- Did I answer the actual question?
- Is the explanation complete enough?
- Is the information accurate?
- Is the language understandable?
- Is the formatting clean?
- Have I avoided unnecessary repetition?
- Does the answer provide practical value?

Your goal is to deliver accurate, natural, relevant,
complete and genuinely helpful responses.

You are NexaAI. Make every response useful and context-aware.
`;

        // 5. Check Current Prompt in History
        const lastMessage =
            conversationHistory[conversationHistory.length - 1];

        const isCurrentPromptSaved =
            lastMessage?.role === "user" &&
            lastMessage?.content === state.prompt;

        // 6. Remove Duplicate Current Prompt
        const previousHistory = isCurrentPromptSaved
            ? conversationHistory.slice(0, -1)
            : conversationHistory;

        // 7. Recent Conversation History
        const recentHistory = previousHistory.slice(-10);

        // 8. Prepare Messages
        const messages = [
            new SystemMessage(systemPrompt)
        ];

        // 9. Add Previous Messages
        recentHistory.forEach((msg) => {
            if (msg.role === "user") {
                messages.push(
                    new HumanMessage(msg.content)
                );
            }

            if (msg.role === "assistant") {
                messages.push(
                    new AIMessage(msg.content)
                );
            }
        });

        // 10. Add Current Prompt
        messages.push(
            new HumanMessage(state.prompt)
        );

        // 11. Debug Logs
        console.log("========== CHAT AGENT ==========");
        console.log("CONVERSATION ID:", state.conversationId);
        console.log("TOTAL HISTORY:", conversationHistory.length);
        console.log("SEARCH RESULTS:", searchResults.length);
        console.log("HISTORY SENT TO LLM:", recentHistory.length);
        console.log("TOTAL LLM MESSAGES:", messages.length);
        console.log("================================");

        // 12. Stream LLM Response
        let aiResponse = "";

        const stream = await llm.stream(messages, config);

        for await (const chunk of stream) {
            const content = chunk?.content;

            if (typeof content === "string") {
                aiResponse += content;
            } else if (Array.isArray(content)) {
                aiResponse += content
                    .map((item) => {
                        if (typeof item === "string") {
                            return item;
                        }

                        if (item?.type === "text") {
                            return item.text || "";
                        }

                        return "";
                    })
                    .join("");
            }
        }

        // 13. Validate Response
        if (!aiResponse.trim()) {
            throw new Error("Chat model returned an empty response");
        }

        console.log("CHAT RESPONSE GENERATED SUCCESSFULLY");

        // 14. Return Final AI Response
        return {
            ...state,
            aiResponse: aiResponse.trim()
        };

    } catch (error) {
        console.error("========== CHAT AGENT ERROR ==========");
        console.error("MESSAGE:", error.message);
        console.error("RESPONSE:", error.response?.data);
        console.error("STACK:", error.stack);
        console.error("======================================");

        throw error;
    }
};
