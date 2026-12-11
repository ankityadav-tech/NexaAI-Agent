
import { createSlice } from "@reduxjs/toolkit";

const messageSlice = createSlice({
    name: "message",

    initialState: {
        messages: [],
        loading: false,
        artifacts: []
    },

    reducers: {
        setMessages: (state, action) => {
            state.messages = action.payload || [];
        },

        addMessage: (state, action) => {
            state.messages.push(action.payload);
        },

        // Append incoming streaming tokens
        appendMessageContent: (state, action) => {
            const lastMessage = state.messages[state.messages.length - 1];

            if (
                lastMessage?.role === "assistant" &&
                typeof action.payload === "string"
            ) {
                lastMessage.content = (lastMessage.content || "") + action.payload;
            }
        },

        // Update final assistant response
        updateLastAssistantMessage: (state, action) => {
            const lastMessage = state.messages[state.messages.length - 1];

            if (lastMessage?.role === "assistant") {
                Object.assign(lastMessage, action.payload);
            }
        },

        // Remove incomplete assistant message
        removeLastAssistantMessage: (state) => {
            const lastMessage = state.messages[state.messages.length - 1];

            if (lastMessage?.role === "assistant") {
                state.messages.pop();
            }
        },

        clearMessages: (state) => {
            state.messages = [];
            state.artifacts = [];
        },

        setMessageLoading: (state, action) => {
            state.loading = action.payload;
        },

        setArtifacts: (state, action) => {
            state.artifacts = action.payload || [];
        }
    }
});

export const {
    setMessages,
    addMessage,
    appendMessageContent,
    updateLastAssistantMessage,
    removeLastAssistantMessage,
    clearMessages,
    setMessageLoading,
    setArtifacts
} = messageSlice.actions;

export default messageSlice.reducer;
