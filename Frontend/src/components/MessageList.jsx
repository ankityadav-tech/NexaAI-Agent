
import React, { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { Sparkles } from 'lucide-react'
import MessageBubble from './MessageBubble'

function MessageList() {

    const messages = useSelector(
        state => state.message?.messages || []
    )

    const loading = useSelector(
        state => state.message?.loading || false
    )

    const bottomRef = useRef(null)
    const [statusIndex, setStatusIndex] = useState(0)

    const statusMessages = [
        'Nexa AI is thinking',
        'Preparing your response',
        'Working on your request'
    ]

    // Change thinking status
    useEffect(() => {

        if (!loading) {
            setStatusIndex(0)
            return
        }

        const interval = setInterval(() => {
            setStatusIndex(prev => (prev + 1) % statusMessages.length)
        }, 2500)

        return () => clearInterval(interval)

    }, [loading])

    // Automatically scroll to latest message
    useEffect(() => {

        bottomRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'end'
        })

    }, [messages, loading])

    return (
        <div className='flex-1 overflow-y-auto px-6 py-6 space-y-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>

            {messages.length === 0 && !loading ? (

                <div className='h-full flex flex-col items-center justify-center gap-4 text-center'>

                    <div className='flex flex-col gap-1.5'>

                        <h1 className='text-[20px] font-semibold text-slate-200 tracking-tight'>
                            NexaAI
                        </h1>

                        <p className='text-[15px] font-semibold text-slate-400 tracking-tight'>
                            How can I help you?
                        </p>

                        <p className='text-[13px] font-semibold text-slate-600 tracking-tight'>
                            Ask me anything - code, ideas, explanations, or just a quick question.
                        </p>

                    </div>

                    <div className='flex flex-wrap justify-center gap-2 mt-1'>

                        {["Write a Netflix clone", "Explain Redis", "Build a dashboard"].map((s, i) => (

                            <button
                                key={i}
                                className='text-[12px] text-slate-400 bg-white/[0.04] border border-white/[0.07] px-3 py-1.5 rounded-lg hover:bg-white/[0.08] hover:text-slate-200 transition-colors duration-150 cursor-pointer'
                            >
                                {s}
                            </button>

                        ))}

                    </div>

                </div>

            ) : (

                <div className='flex flex-col gap-5'>

                    {messages.map((msg, i) => (

                        <div key={msg?._id || i}>

                            <MessageBubble
                                role={msg?.role}
                                content={msg?.content}
                                images={msg?.images || []}
                            />

                        </div>

                    ))}

                </div>

            )}

            {/* AI Thinking Indicator */}
            {loading && (

                <div className='flex items-start gap-3 animate-in fade-in duration-300'>

                    <div className='w-8 h-8 rounded-xl bg-violet-500/10 border border-violet-400/20 flex items-center justify-center shrink-0'>

                        <Sparkles
                            size={16}
                            className='text-violet-400 animate-pulse'
                        />

                    </div>

                    <div className='flex flex-col gap-2 pt-1'>

                        <div className='flex items-center gap-2'>

                            <span className='text-[13px] font-semibold text-slate-200'>
                                Nexa AI
                            </span>

                            <span className='text-[10px] text-violet-400 bg-violet-500/10 border border-violet-400/10 px-2 py-0.5 rounded-full'>
                                Thinking
                            </span>

                        </div>

                        <div className='flex items-center gap-2'>

                            <span className='text-[13px] text-slate-400 transition-all duration-300'>
                                {statusMessages[statusIndex]}
                            </span>

                            <div className='flex items-center gap-1'>

                                {[0, 1, 2].map(dot => (

                                    <span
                                        key={dot}
                                        className='w-1.5 h-1.5 rounded-full bg-violet-400 animate-bounce'
                                        style={{
                                            animationDelay: `${dot * 150}ms`
                                        }}
                                    />

                                ))}

                            </div>

                        </div>

                    </div>

                </div>

            )}

            <div ref={bottomRef} />

        </div>
    )
}

export default MessageList
