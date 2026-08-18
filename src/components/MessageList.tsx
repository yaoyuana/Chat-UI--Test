import { memo } from 'react'
import { AnimatePresence } from 'framer-motion'
import type { ChatMessage } from '../types/chat'
import { MessageItem } from './MessageItem'

interface MessageListProps {
  messages: ChatMessage[]
  onRegenerate: (id: string) => void
  onEdit: (id: string, content: string) => void
}

export const MessageList = memo(function MessageList({
  messages,
  onRegenerate,
  onEdit,
}: MessageListProps) {
  const lastAssistantId = [...messages].reverse().find((message) => message.role === 'assistant')?.id

  return (
    <div className="flex flex-col gap-6 py-6">
      <AnimatePresence initial={false} mode="popLayout">
        {messages.map((message) => (
          <MessageItem
            key={message.id}
            message={message}
            isLastAssistant={message.id === lastAssistantId}
            onRegenerate={onRegenerate}
            onEdit={onEdit}
          />
        ))}
      </AnimatePresence>
    </div>
  )
})
