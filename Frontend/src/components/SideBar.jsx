
import React, { useEffect, useState } from 'react'

import {
    MessageSquare,
    PanelLeft,
    PanelRight,
    PenSquare,
    Plus,
    Bot,
    Coins,
    LogOut,
    X,
    Sparkles,
    Search
} from "lucide-react"

import { getConversation } from '../Features/getConversation'
import { createConversation } from '../Features/createConversation.js'
import logOut from '../Features/logOut.js'

import { useDispatch, useSelector } from 'react-redux'

import {
    addConversation,
    setConversation,
    setselectConversation
} from '../redux/conversationSlice'

import { setMessages } from "../redux/messageSlice.js";
import { setUserdata } from '../redux/userSlice.js'

import BillingDrawer from './BillingDrawer.jsx'


function SideBar() {

    const [collapsed, setCollapsed] = useState(false)
    const [mobileOpen, setMobileOpen] = useState(false)
    const [isMobile, setIsMobile] = useState(
        () => window.innerWidth < 1024
    )

    const [imageError, setImageError] = useState(false)
    const [showBilling, setShowBilling] = useState(false)

    const dispatch = useDispatch()

    const { conversation = [], selectedConversation } = useSelector(
        state => state.conversation
    )

    const { userData } = useSelector(
        state => state.user
    )


    // Responsive screen detection
    useEffect(() => {

        const handleResize = () => {

            const mobile = window.innerWidth < 1024

            setIsMobile(mobile)

            if (!mobile) {
                setMobileOpen(false)
            }

        }

        window.addEventListener("resize", handleResize)

        return () => {
            window.removeEventListener("resize", handleResize)
        }

    }, [])


    // Reset broken profile image
    const profileImage =
        userData?.photoURL ||
        userData?.picture ||
        userData?.avatar ||
        userData?.avtar

    useEffect(() => {
        setImageError(false)
    }, [profileImage])


    // Fetch conversations and restore selected conversation
    useEffect(() => {

        let cancelled = false

        const getConv = async () => {

            const initialSelectedId = localStorage.getItem(
                "selectedConversationId"
            )

            try {

                const data = await getConversation()

                const conversations = Array.isArray(data)
                    ? data
                    : data?.conversations || []

                if (cancelled) return

                dispatch(setConversation(conversations))

                const currentSelectedId = localStorage.getItem(
                    "selectedConversationId"
                )

                if (currentSelectedId !== initialSelectedId) {
                    return
                }

                const savedConversation = conversations.find(
                    conv => conv._id === currentSelectedId
                )

                if (savedConversation) {

                    dispatch(setselectConversation(savedConversation))

                } else if (!currentSelectedId) {

                    dispatch(setselectConversation(null))
                    dispatch(setMessages([]))

                } else {

                    dispatch(setselectConversation(null))
                    dispatch(setMessages([]))

                    localStorage.removeItem("selectedConversationId")

                }

            } catch (error) {

                console.log("Get Conversation Error:", error)

            }

        }

        if (userData?.userId || userData?._id) {
            getConv()
        }

        return () => {
            cancelled = true
        }

    }, [userData?.userId, userData?._id, dispatch])


    // Save selected conversation
    useEffect(() => {

        if (selectedConversation?._id) {

            localStorage.setItem(
                "selectedConversationId",
                selectedConversation._id
            )

        }

    }, [selectedConversation?._id])


    // Select conversation
    const handleSelectConversation = (conv) => {

        localStorage.setItem(
            "selectedConversationId",
            conv._id
        )

        dispatch(setselectConversation(conv))

        if (isMobile) {
            setMobileOpen(false)
        }

    }


    // Create new conversation
    const handleCreateConversation = async () => {

        try {

            const data = await createConversation()

            console.log("CREATED CONVERSATION:", data)

            const newConversation = data?.conversation || data

            if (!newConversation?._id) {

                console.log("Invalid conversation response:", data)
                return

            }

            localStorage.setItem(
                "selectedConversationId",
                newConversation._id
            )

            dispatch(addConversation(newConversation))
            dispatch(setselectConversation(newConversation))
            dispatch(setMessages([]))

            if (isMobile) {
                setMobileOpen(false)
            }

        } catch (error) {

            console.log("Create Conversation Error:", error)

        }

    }


    // Logout
    const handleLogout = async () => {

        try {

            await logOut()

        } catch (error) {

            console.log("Logout Error:", error)

        } finally {

            dispatch(setUserdata(null))
            dispatch(setMessages([]))
            dispatch(setselectConversation(null))

            localStorage.removeItem("selectedConversationId")

        }

    }


    const isExpanded = !collapsed || isMobile


    return (

        <>

            {/* Mobile menu button */}

            {isMobile && !mobileOpen && (

                <button
                    onClick={() => setMobileOpen(true)}
                    aria-label="Open sidebar"
                    className="
                        fixed top-3 left-3 z-40
                        flex items-center justify-center
                        w-10 h-10
                        rounded-xl
                        bg-[#171a23]
                        border border-white/[0.08]
                        text-slate-300
                        shadow-xl
                        hover:bg-white/[0.08]
                        hover:text-white
                        transition-all
                    "
                >
                    <PanelLeft size={19} />
                </button>

            )}


            {/* Mobile backdrop */}

            {isMobile && mobileOpen && (

                <div
                    onClick={() => setMobileOpen(false)}
                    className="
                        fixed inset-0 z-40
                        bg-black/65
                        backdrop-blur-[2px]
                        transition-opacity
                    "
                />

            )}


            {/* Sidebar */}

            <aside
                className={`
                    fixed lg:static
                    inset-y-0 left-0
                    z-50
                    h-screen
                    shrink-0
                    flex flex-col
                    bg-[#0d0f14]
                    border-r border-white/[0.07]
                    transition-all duration-300 ease-in-out

                    ${
                        isMobile
                            ? `w-[290px] max-w-[85vw] ${
                                mobileOpen
                                    ? "translate-x-0"
                                    : "-translate-x-full"
                            }`
                            : collapsed
                                ? "w-[72px]"
                                : "w-[280px]"
                    }
                `}
            >

                {/* Header */}

                <div className={`
                    flex items-center
                    h-[65px]
                    shrink-0
                    border-b border-white/[0.06]
                    ${isExpanded ? "px-4 gap-3" : "justify-center"}
                `}>

                    <div className="
                        flex items-center justify-center
                        w-9 h-9 shrink-0
                        rounded-xl
                        bg-gradient-to-br from-indigo-500 to-violet-700
                        shadow-lg shadow-indigo-500/20
                    ">
                        <Sparkles size={19} className="text-white" />
                    </div>


                    {isExpanded && (

                        <span className="
                            flex-1
                            text-[17px]
                            font-semibold
                            tracking-tight
                            text-white
                        ">
                            NexaAi
                        </span>

                    )}


                    {/* Mobile close */}

                    {isMobile && (

                        <button
                            onClick={() => setMobileOpen(false)}
                            aria-label="Close sidebar"
                            className="
                                flex items-center justify-center
                                w-8 h-8
                                rounded-lg
                                text-slate-500
                                hover:text-white
                                hover:bg-white/[0.06]
                                transition-all
                            "
                        >
                            <X size={19} />
                        </button>

                    )}


                    {/* Desktop collapse */}

                    {!isMobile && (

                        <button
                            onClick={() => setCollapsed(!collapsed)}
                            aria-label="Toggle sidebar"
                            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                            className="
                                flex items-center justify-center
                                w-8 h-8
                                rounded-lg
                                text-slate-500
                                hover:text-white
                                hover:bg-white/[0.06]
                                transition-all
                            "
                        >
                            {collapsed
                                ? <PanelRight size={18} />
                                : <PanelLeft size={18} />
                            }
                        </button>

                    )}

                </div>


                {/* New Chat */}

                <div className="px-3 pt-4 pb-3 shrink-0">

                    <button
                        onClick={handleCreateConversation}
                        title="New Chat"
                        className={`
                            group
                            flex items-center
                            ${isExpanded ? "w-full gap-3 px-3" : "w-full justify-center"}
                            h-[43px]
                            rounded-xl
                            border border-indigo-400/20
                            bg-gradient-to-r from-indigo-500/15 to-violet-500/10
                            text-indigo-300
                            hover:from-indigo-500/25
                            hover:to-violet-500/20
                            hover:border-indigo-400/30
                            transition-all duration-200
                        `}
                    >

                        <Plus
                            size={19}
                            className="shrink-0 group-hover:rotate-90 transition-transform duration-200"
                        />

                        {isExpanded && (

                            <span className="text-[13px] font-semibold">
                                New Chat
                            </span>

                        )}

                    </button>

                </div>


                {/* Conversation heading */}

                {isExpanded && (

                    <div className="
                        flex items-center justify-between
                        px-5
                        pt-2 pb-3
                        shrink-0
                    ">

                        <span className="
                            text-[10px]
                            font-semibold
                            uppercase
                            tracking-[1.5px]
                            text-slate-500
                        ">
                            Your conversations
                        </span>

                        <span className="
                            text-[10px]
                            text-slate-500
                            bg-white/[0.04]
                            px-2 py-0.5
                            rounded-md
                        ">
                            {conversation.length}
                        </span>

                    </div>

                )}


                {/* Conversations */}

                <div className="
                    flex-1
                    min-h-0
                    overflow-y-auto
                    px-2.5
                    pb-3
                    [scrollbar-width:thin]
                    [scrollbar-color:rgba(255,255,255,0.1)_transparent]
                ">

                    {conversation.length === 0 ? (

                        isExpanded && (

                            <div className="
                                flex flex-col items-center
                                justify-center
                                py-12 px-4
                                text-center
                            ">

                                <div className="
                                    flex items-center justify-center
                                    w-11 h-11
                                    rounded-2xl
                                    bg-white/[0.04]
                                    border border-white/[0.06]
                                    mb-3
                                ">
                                    <MessageSquare
                                        size={19}
                                        className="text-slate-500"
                                    />
                                </div>

                                <p className="text-[12px] font-medium text-slate-400">
                                    No conversations yet
                                </p>

                                <p className="text-[11px] text-slate-600 mt-1">
                                    Start a new chat to begin.
                                </p>

                            </div>

                        )

                    ) : (

                        conversation.map((conv, i) => {

                            const isActive =
                                selectedConversation?._id === conv?._id

                            return (

                                <button
                                    key={conv?._id || i}
                                    onClick={() => handleSelectConversation(conv)}
                                    title={!isExpanded ? conv?.title || "New Chat" : undefined}
                                    className={`
                                        group
                                        relative
                                        flex items-center
                                        w-full
                                        ${isExpanded ? "gap-3 px-3" : "justify-center"}
                                        min-h-[43px]
                                        mb-1
                                        rounded-xl
                                        text-left
                                        border
                                        transition-all duration-200

                                        ${
                                            isActive
                                                ? "bg-indigo-500/[0.12] border-indigo-400/20 text-white"
                                                : "bg-transparent border-transparent text-slate-400 hover:bg-white/[0.045] hover:text-slate-200"
                                        }
                                    `}
                                >

                                    {/* Active indicator */}

                                    {isActive && (

                                        <span className="
                                            absolute left-0
                                            top-2 bottom-2
                                            w-[3px]
                                            rounded-full
                                            bg-indigo-400
                                        " />

                                    )}


                                    <div className={`
                                        flex items-center justify-center
                                        w-[29px] h-[29px]
                                        shrink-0
                                        rounded-lg
                                        transition-colors

                                        ${
                                            isActive
                                                ? "bg-indigo-500/20 text-indigo-300"
                                                : "bg-white/[0.04] text-slate-500 group-hover:bg-white/[0.08]"
                                        }
                                    `}>
                                        <MessageSquare size={15} />
                                    </div>


                                    {isExpanded && (

                                        <span className={`
                                            flex-1
                                            min-w-0
                                            text-[12.5px]
                                            font-medium
                                            truncate
                                            ${isActive
                                                ? "text-slate-100"
                                                : "text-slate-400 group-hover:text-slate-200"
                                            }
                                        `}>
                                            {conv?.title || "New Chat"}
                                        </span>

                                    )}

                                </button>

                            )

                        })

                    )}

                </div>


                {/* Bottom section */}

                <div className="shrink-0 mt-auto">

                    <div className="mx-3 h-px bg-white/[0.07]" />


                    {/* User profile */}

                    <div className="p-3">

                        {userData ? (

                            <div className={`
                                flex items-center
                                ${isExpanded ? "gap-2.5 px-2 py-2" : "justify-center py-2"}
                                rounded-xl
                                hover:bg-white/[0.04]
                                transition-colors
                            `}>

                                {/* Avatar */}

                                <div className="
                                    flex items-center justify-center
                                    w-10 h-10
                                    shrink-0
                                    rounded-full
                                    overflow-hidden
                                    border border-white/10
                                    bg-indigo-500/10
                                ">

                                    {profileImage && !imageError ? (

                                        <img
                                            className="w-full h-full object-cover"
                                            src={profileImage}
                                            alt="Profile"
                                            onError={() => setImageError(true)}
                                        />

                                    ) : (

                                        <Bot
                                            size={21}
                                            className="text-indigo-400"
                                        />

                                    )}

                                </div>


                                {isExpanded && (

                                    <>

                                        <div className="flex-1 min-w-0">

                                            <p className="
                                                text-[12.5px]
                                                font-semibold
                                                text-slate-100
                                                truncate
                                            ">
                                                {userData?.name || "User"}
                                            </p>

                                            <p className="
                                                text-[10.5px]
                                                text-slate-500
                                                mt-1
                                                truncate
                                            ">
                                                {userData?.plan || "Free"} Plan
                                            </p>

                                            <p className="
                                                flex items-center gap-1
                                                text-[10.5px]
                                                text-yellow-500
                                                mt-1
                                            ">
                                                <Coins size={11} />
                                                {userData?.credits ?? 0} Credits
                                            </p>

                                        </div>


                                        <div className="flex flex-col gap-1">

                                            <button
                                                onClick={() => setShowBilling(true)}
                                                title="Billing"
                                                className="
                                                    flex items-center justify-center
                                                    w-8 h-8
                                                    rounded-lg
                                                    text-yellow-500/80
                                                    hover:text-yellow-400
                                                    hover:bg-yellow-500/10
                                                    transition-all
                                                "
                                            >
                                                <Coins size={17} />
                                            </button>


                                            <button
                                                onClick={handleLogout}
                                                title="Logout"
                                                className="
                                                    flex items-center justify-center
                                                    w-8 h-8
                                                    rounded-lg
                                                    text-slate-500
                                                    hover:text-red-400
                                                    hover:bg-red-500/10
                                                    transition-all
                                                "
                                            >
                                                <LogOut size={17} />
                                            </button>

                                        </div>

                                    </>

                                )}


                                {!isExpanded && (

                                    <button
                                        onClick={handleLogout}
                                        title="Logout"
                                        className="
                                            absolute
                                            opacity-0
                                            pointer-events-none
                                        "
                                    >
                                        <LogOut size={16} />
                                    </button>

                                )}

                            </div>

                        ) : (

                            <div className="flex items-center justify-center py-2">
                                <Bot size={22} className="text-indigo-400" />
                            </div>

                        )}

                    </div>

                </div>


                {/* Billing drawer */}

                <BillingDrawer
                    open={showBilling}
                    onClose={() => setShowBilling(false)}
                />

            </aside>

        </>

    )

}

export default SideBar
