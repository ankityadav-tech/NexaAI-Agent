
import React, { useEffect } from 'react'
import Navbaar from './Navbaar'
import MessageList from './MessageList'
import ChatInput from './ChatInput'
import { useDispatch, useSelector } from 'react-redux'
import getMessages from '../Features/getMessages'
import { setMessages, setArtifacts } from '../redux/messageSlice'

function ChatArea() {

    const { selectedConversation } = useSelector(
        state => state.conversation
    )

    const dispatch = useDispatch()

    useEffect(() => {

        let cancelled = false

        const getMesg = async () => {

            if (!selectedConversation?._id) {
                dispatch(setMessages([]))
                dispatch(setArtifacts([]))
                return
            }

            if (selectedConversation.title === "New Chat") {
                dispatch(setMessages([]))
                dispatch(setArtifacts([]))
                return
            }

            try {
                const data = await getMessages(selectedConversation._id)

                console.log("GET MESSAGES RESPONSE:", data)

                const messages = Array.isArray(data)
                    ? data
                    : data?.messages || []

                if (!cancelled) {

                    dispatch(setMessages(messages))

                    const latestArtifactsMessage = [...messages]
                        .reverse()
                        .find(msg =>
                            Array.isArray(msg.artifacts) &&
                            msg.artifacts.length > 0
                        )

                    dispatch(
                        setArtifacts(
                            latestArtifactsMessage?.artifacts || []
                        )
                    )
                }

            } catch (error) {
                console.error("GET MESSAGES ERROR:", error)
            }
        }

        getMesg()

        return () => {
            cancelled = true
        }

    }, [selectedConversation?._id, dispatch])

    return (
        <div className='flex-1 min-w-0 w-full h-full flex flex-col overflow-hidden'>

            <Navbaar />

            <MessageList />

            <ChatInput />

        </div>
    )
}

export default ChatArea
