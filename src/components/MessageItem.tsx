import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Copy, Pencil, RefreshCw } from 'lucide-react'
import type { ChatMessage } from '../types/chat'
import { stripMarkdown } from '../lib/stripMarkdown'
import { AnimatedBubble } from './AnimatedBubble'
import { MarkdownContent } from './MarkdownContent'

interface MessageItemProps {
  message: ChatMessage
  isLastAssistant: boolean
  onRegenerate: (id: string) => void
  onEdit: (id: string, content: string) => void
}

function useChunkTrail(content: string, streaming: boolean) {
  const prevRef = useRef('')
  const [stable, setStable] = useState(content)
  const [trail, setTrail] = useState('')

  useEffect(() => {
    if (!streaming) {
      prevRef.current = content
      setStable(content)
      setTrail('')
      return
    }
    if (content.startsWith(prevRef.current)) {
      setStable(prevRef.current)
      setTrail(content.slice(prevRef.current.length))
      prevRef.current = content
      return
    }
    prevRef.current = content
    setStable(content)
    setTrail('')
  }, [content, streaming])

  return { stable, trail }
}

function PendingDots() {
  return (
    <div className="flex h-7 items-center gap-1 px-1" aria-label="正在生成">
      {[0, 1, 2].map((index) => (
        <span key={index} className="pending-dot" style={{ animationDelay: `${index * 120}ms` }} />
      ))}
    </div>
  )
}

export const MessageItem = memo(function MessageItem({
  message,
  isLastAssistant,
  onRegenerate,
  onEdit,
}: MessageItemProps) {
  const streaming = message.status === 'streaming' || message.status === 'pending'
  const { stable, trail } = useChunkTrail(message.content, message.status === 'streaming')
  const [copied, setCopied] = useState(false)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(message.content)
  const isUser = message.role === 'user'

  const copy = useCallback(async () => {
    const plain = stripMarkdown(message.content)
    await navigator.clipboard.writeText(plain)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1400)
  }, [message.content])

  const saveEdit = () => {
    const next = draft.trim()
    if (!next || next === message.content) {
      setEditing(false)
      setDraft(message.content)
      return
    }
    setEditing(false)
    onEdit(message.id, next)
  }

  return (
    <motion.article
      layout="position"
      initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      exit={{ opacity: 0, y: -10, height: 0, marginBottom: 0, overflow: 'hidden' }}
      transition={{ duration: 0.28, ease: [0.25, 0.1, 0.25, 1] }}
      className={`group relative mx-auto flex w-full max-w-3xl gap-3 px-4 ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      {!isUser ? (
        <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-[11px] font-semibold text-white shadow-[0_0_0_1px_rgba(255,255,255,0.08)]">
          L
        </div>
      ) : null}

      <div className={`min-w-0 ${isUser ? 'max-w-[min(100%,36rem)]' : 'flex-1'}`}>
        <AnimatedBubble
          active={streaming}
          className={
            isUser
              ? 'rounded-[22px] rounded-br-md bg-bubble px-4 py-3 text-[15px] leading-7 text-zinc-50'
              : 'rounded-[22px] rounded-tl-md px-1 py-1'
          }
        >
          {editing ? (
            <div className="space-y-2">
              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                className="min-h-[96px] w-full resize-none rounded-2xl border border-white/10 bg-black/30 px-3 py-2 text-[15px] leading-7 text-zinc-100 outline-none focus:border-accent/60"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className="rounded-full px-3 py-1 text-xs text-zinc-400 hover:text-zinc-200"
                  onClick={() => {
                    setEditing(false)
                    setDraft(message.content)
                  }}
                >
                  取消
                </button>
                <button
                  type="button"
                  className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-white"
                  onClick={saveEdit}
                >
                  保存并重发
                </button>
              </div>
            </div>
          ) : streaming && !message.content ? (
            <PendingDots />
          ) : (
            <div className="relative">
              {isUser ? (
                <p className="whitespace-pre-wrap">
                  {message.content}
                  {message.status === 'streaming' ? <span className="streaming-caret" aria-hidden /> : null}
                </p>
              ) : (
                <div>
                  <MarkdownContent
                    text={stable}
                    trailing={trail}
                    caret={message.status === 'streaming'}
                  />
                </div>
              )}
              {message.status === 'error' ? (
                <p className="mt-2 text-sm text-red-300">生成失败。可以点击重试，或换一种问法。</p>
              ) : null}
            </div>
          )}
        </AnimatedBubble>

        {!editing && message.status !== 'pending' ? (
          <div
            className={`mt-1 flex gap-0.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100 ${
              isUser ? 'justify-end' : 'justify-start'
            }`}
          >
            {message.content && message.status !== 'streaming' ? (
              <button
                type="button"
                onClick={() => void copy()}
                className="icon-btn"
                aria-label="复制"
                title="复制（已去 Markdown）"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            ) : null}
            {isUser ? (
              <button
                type="button"
                onClick={() => {
                  setDraft(message.content)
                  setEditing(true)
                }}
                className="icon-btn"
                aria-label="编辑"
                title="编辑并重发"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            ) : null}
            {!isUser && isLastAssistant && message.status !== 'streaming' ? (
              <button
                type="button"
                onClick={() => onRegenerate(message.id)}
                className="icon-btn"
                aria-label="重试"
                title="重新生成"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </motion.article>
  )
})
