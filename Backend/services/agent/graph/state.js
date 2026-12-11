import { Annotation } from "@langchain/langgraph";

export const agentState = Annotation.Root({
    prompt: Annotation({
        default: () => ""
    }),

    aiResponse: Annotation({
        default: () => ""
    }),

    agent: Annotation({
        default: () => "auto"
    }),

    conversationId: Annotation(),
    userId: Annotation(),

    searchResults: Annotation({
        default: () => []
    }),

    images: Annotation({
        default: () => []
    }),

    file: Annotation(),

    artifacts: Annotation({
        default: () => []
    }),

    messages: Annotation({
        default: () => []
    }),

    summary: Annotation({
        default: () => ""
    })
});