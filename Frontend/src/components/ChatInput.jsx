
import {
    ArrowUp,
    Code2,
    FileText,
    Globe,
    ImageIcon,
    Mic,
    MicOff,
    MessageSquare,
    Paperclip,
    Presentation,
    Zap,
    X
} from 'lucide-react';

import React, { useEffect, useRef, useState } from 'react';

import sendMessage from '../Features/sendMessage';

import { useDispatch, useSelector } from 'react-redux';

import {
    setArtifacts,
    addMessage,
    appendMessageContent,
    updateLastAssistantMessage,
    removeLastAssistantMessage,
    clearMessages,
    setMessageLoading
} from '../redux/messageSlice';

import { createConversation } from '../Features/createConversation';

import {
    addConversation,
    setConvTitle,
    setselectConversation
} from '../redux/conversationSlice';

import { updateConversation } from '../Features/updateConversation';


function ChatInput() {

    const [value, setValue] = useState("");
    const [selectedAgent, setSelectedAgent] = useState("auto");
    const [isSending, setIsSending] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);

    const [isListening, setIsListening] = useState(false);
    const [voiceError, setVoiceError] = useState("");

    const fileRef = useRef(null);
    const recognitionRef = useRef(null);

    const { selectedConversation } = useSelector(
        state => state.conversation
    );

    const dispatch = useDispatch();


    // Stop microphone when component unmounts
    useEffect(() => {
        return () => {
            if (recognitionRef.current) {
                recognitionRef.current.onend = null;
                recognitionRef.current.stop();
                recognitionRef.current = null;
            }
        };
    }, []);


    // Start / Stop voice recognition
    const handleMicClick = () => {

        if (isSending) return;

        // Stop microphone
        if (isListening) {
            recognitionRef.current?.stop();
            return;
        }

        // Browser speech recognition support
        const SpeechRecognition =
            window.SpeechRecognition ||
            window.webkitSpeechRecognition;

        if (!SpeechRecognition) {
            setVoiceError(
                "Voice input is not supported in this browser. Please use Google Chrome."
            );
            return;
        }

        setVoiceError("");

        const recognition = new SpeechRecognition();

        recognition.lang = navigator.language || "en-US";
        recognition.continuous = true;
        recognition.interimResults = true;

        // Preserve existing textarea text
        const previousText = value.trim();

        const prefix = previousText
            ? `${previousText} `
            : "";

        recognition.onstart = () => {
            setIsListening(true);
            console.log("MICROPHONE STARTED");
        };

        recognition.onresult = (event) => {

            let transcript = "";

            for (
                let i = 0;
                i < event.results.length;
                i++
            ) {
                transcript += event.results[i][0].transcript;
            }

            setValue(prefix + transcript.trim());
        };

        recognition.onerror = (event) => {

            console.error("VOICE RECOGNITION ERROR:", event.error);

            if (event.error === "not-allowed") {
                setVoiceError(
                    "Microphone permission denied. Please allow microphone access in browser settings."
                );
            } else if (event.error === "no-speech") {
                setVoiceError(
                    "No speech detected. Please try speaking again."
                );
            } else if (event.error === "network") {
                setVoiceError(
                    "Network error during voice recognition. Please try again."
                );
            } else if (event.error !== "aborted") {
                setVoiceError(
                    "Voice recognition failed. Please try again."
                );
            }
        };

        recognition.onend = () => {
            setIsListening(false);
            recognitionRef.current = null;
            console.log("MICROPHONE STOPPED");
        };

        try {
            recognitionRef.current = recognition;
            recognition.start();
        } catch (error) {
            console.error("MIC START ERROR:", error);

            recognitionRef.current = null;
            setIsListening(false);

            setVoiceError(
                "Unable to start microphone. Please try again."
            );
        }
    };


    const handleSendMessage = async () => {

        const prompt = value.trim();

        if ((!prompt && !selectedFile) || isSending) return;

        // Stop microphone before sending
        if (recognitionRef.current) {
            recognitionRef.current.stop();
        }

        setIsSending(true);

        dispatch(setMessageLoading(true));

        let assistantMessageStarted = false;

        try {

            let conversation = selectedConversation;

            // 1. Create new conversation
            if (!conversation?._id) {

                const data = await createConversation();
                const conv = data?.conversation || data;

                if (!conv?._id) {
                    throw new Error("Conversation creation failed");
                }

                localStorage.setItem(
                    "selectedConversationId",
                    conv._id
                );

                dispatch(clearMessages());

                dispatch(addConversation(conv));

                dispatch(setselectConversation(conv));

                conversation = conv;
            }

            // 2. Update conversation title
            if (conversation.title === "New Chat" && prompt) {

                const updated = await updateConversation({
                    id: conversation._id,
                    title: prompt
                });

                if (!updated) {
                    console.error("Conversation title update failed");
                }

                dispatch(setConvTitle({
                    conversationId: conversation._id,
                    title: prompt
                }));
            }

            // 3. Create FormData
            const formData = new FormData();

            formData.append("prompt", prompt);
            formData.append("conversation", conversation._id);
            formData.append("agent", selectedAgent.toLowerCase());

            if (selectedFile) {
                formData.append("file", selectedFile);
            }

            console.log("API REQUEST:", {
                prompt,
                conversation: conversation._id,
                agent: selectedAgent,
                file: selectedFile
            });

            // 4. Show user message
            if (prompt) {
                dispatch(addMessage({
                    role: "user",
                    content: prompt
                }));
            }

            setValue("");
            setVoiceError("");

            // 5. Add empty assistant message
            dispatch(addMessage({
                role: "assistant",
                content: "",
                images: []
            }));

            assistantMessageStarted = true;

            // 6. Start streaming request
            const data = await sendMessage(formData, {

                onThinking: (event) => {
                    console.log("AI THINKING:", event.message);
                },

                onToken: (token) => {
                    dispatch(appendMessageContent(token));
                },

                onDone: (result) => {

                    console.log("STREAM COMPLETED:", result);

                    dispatch(setArtifacts(result.artifacts || []));

                    dispatch(updateLastAssistantMessage({
                        content: result.aiResponse || "",
                        images: result.images || []
                    }));
                }
            });

            if (!data) {
                throw new Error("Empty server response");
            }

            console.log("SERVER RESPONSE:", data);

            // 7. Update final response
            dispatch(setArtifacts(data.artifacts || []));

            dispatch(updateLastAssistantMessage({
                content: data.aiResponse || "",
                images: data.images || []
            }));

            // 8. Clear selected file
            setSelectedFile(null);

            if (fileRef.current) {
                fileRef.current.value = "";
            }

            console.log("ASSISTANT RESPONSE COMPLETED");

        } catch (error) {

            console.error("SEND MESSAGE ERROR:", error);

            if (assistantMessageStarted) {
                dispatch(removeLastAssistantMessage());
            }

            setValue(prompt);

        } finally {

            setIsSending(false);

            dispatch(setMessageLoading(false));
        }
    };


    const agents = [
        {
            id: "auto",
            icon: Zap,
            label: "Auto"
        },
        {
            id: "chat",
            icon: MessageSquare,
            label: "Chat"
        },
        {
            id: "coding",
            icon: Code2,
            label: "Coding"
        },
        {
            id: "pdf",
            icon: FileText,
            label: "PDF"
        },
        {
            id: "ppt",
            icon: Presentation,
            label: "PPT"
        },
        {
            id: "image",
            icon: ImageIcon,
            label: "Genimage"
        },
        {
            id: "search",
            icon: Globe,
            label: "Search"
        }
    ];


    return (

        <div className='w-full overflow-hidden px-3 md:px-5 py-4 border-t border-white/[0.06] bg-[#0d0f14]'>

            <div className='flex flex-col gap-2 bg-[#171a23] border border-white/[0.08] rounded-2xl px-4 pt-3.5 pb-3 focus-within:border-indigo-500/50 transition-all duration-200'>

                {/* Agent Selection */}
                <div className='flex w-[80%] gap-2 pr-2 flex-wrap'>

                    {agents.map((agent) => {

                        const isActive = selectedAgent === agent.id;
                        const Icon = agent.icon;

                        return (

                            <div
                                key={agent.id}
                                onClick={() => !isSending && setSelectedAgent(agent.id)}
                                className={`
                                    flex-shrink-0
                                    cursor-pointer
                                    inline-flex
                                    items-center
                                    gap-1.5
                                    px-3
                                    py-2
                                    rounded-full
                                    text-xs
                                    font-medium
                                    border
                                    transition-all
                                    ${isActive
                                        ? "bg-gradient-to-r from-indigo-500 to-violet-600 text-white border-transparent shadow-[0_1px_8px_rgba(99,102,241,.35)]"
                                        : "bg-white/[0.03] text-slate-400 border-white/[0.06] hover:bg-white/[0.07]"
                                    }
                                    ${isSending ? "opacity-50 cursor-not-allowed" : ""}
                                `}
                            >

                                <Icon
                                    size={14}
                                    className={
                                        isActive
                                            ? "text-white"
                                            : "text-slate-500"
                                    }
                                />

                                {agent.label}

                            </div>
                        );
                    })}

                </div>


                {/* Selected File */}
                {selectedFile && (
                    <div className='my-3'>

                        <div className='inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2'>

                            {selectedFile.type === "application/pdf" ? (
                                <FileText size={20} className="text-red-400" />
                            ) : selectedFile.type.startsWith("image/") ? (
                                <img
                                    src={URL.createObjectURL(selectedFile)}
                                    alt="Selected file"
                                    className="h-10 w-10 rounded-xl object-cover"
                                />
                            ) : null}

                            <span className="text-xs text-slate-300 max-w-[150px] truncate">
                                {selectedFile.name}
                            </span>

                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedFile(null);

                                    if (fileRef.current) {
                                        fileRef.current.value = "";
                                    }
                                }}
                                className="flex items-center justify-center w-6 h-6 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-all"
                            >
                                <X size={15} />
                            </button>

                        </div>

                    </div>
                )}


                {/* Text Input */}
                <textarea
                    placeholder={
                        isListening
                            ? "Listening... Speak now"
                            : "Ask anything..."
                    }
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleSendMessage();
                        }
                    }}
                    rows={3}
                    disabled={isSending}
                    className='w-full bg-transparent outline-none resize-none border-0 ring-0 text-[14px] text-slate-200 placeholder:text-slate-500 leading-relaxed px-2 py-2 rounded-xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
                />


                {/* Voice Error */}
                {voiceError && (
                    <p className="text-xs text-red-400 px-2">
                        {voiceError}
                    </p>
                )}


                <div className='flex items-center justify-between'>

                    <div className='flex items-center gap-1'>

                        {/* File Input */}
                        <input
                            type="file"
                            accept='.pdf,image/*'
                            hidden
                            ref={fileRef}
                            onChange={(e) => {

                                const file = e.target.files[0];

                                if (file) {
                                    setSelectedFile(file);
                                }

                            }}
                        />


                        {/* Attachment Button */}
                        <button
                            type="button"
                            disabled={isSending}
                            className='flex items-center justify-center w-8 h-8 rounded-lg text-slate-600 hover:text-slate-400 hover:bg-white/[0.05] border border-transparent hover:border-white/[0.06] transition-all duration-150 bg-transparent cursor-pointer'
                            onClick={() => fileRef.current?.click()}
                        >
                            <Paperclip size={16} />
                        </button>


                        {/* Microphone Button */}
                        <button
                            type="button"
                            disabled={isSending}
                            onClick={handleMicClick}
                            title={
                                isListening
                                    ? "Stop voice input"
                                    : "Start voice input"
                            }
                            className={`
                                flex items-center justify-center
                                w-8 h-8 rounded-lg
                                border transition-all duration-200
                                ${isListening
                                    ? "text-red-400 bg-red-500/10 border-red-500/30 animate-pulse"
                                    : "text-slate-500 hover:text-white hover:bg-white/[0.05] border-transparent"
                                }
                                ${isSending ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}
                            `}
                        >
                            {isListening ? (
                                <MicOff size={17} />
                            ) : (
                                <Mic size={17} />
                            )}
                        </button>

                    </div>


                    {/* Send Button */}
                    <button
                        onClick={handleSendMessage}
                        disabled={(!value.trim() && !selectedFile) || isSending}
                        className={`
                            w-9 h-9 flex items-center justify-center
                            rounded-full transition-all duration-200
                            ${(value.trim() || selectedFile) && !isSending
                                ? 'bg-blue-500 text-white hover:bg-blue-600 cursor-pointer'
                                : 'bg-slate-600 text-slate-400 opacity-40 cursor-not-allowed'
                            }
                        `}
                    >
                        <ArrowUp size={20} strokeWidth={2.5} />
                    </button>

                </div>

            </div>

        </div>
    );
}

export default ChatInput;
