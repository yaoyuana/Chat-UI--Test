import { useCallback, useMemo, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { MessageSquarePlus, Sparkles, Terminal, Wind } from 'lucide-react'
import { useChatScroll } from '../hooks/useChatScroll'
import { useChatStream } from '../hooks/useChatStream'
import { InputArea } from './InputArea'
import { MessageList } from './MessageList'
import { ScrollToBottomButton } from './ScrollToBottomButton'

const STARTERS = [
  { icon: Wind, title: '写一段长文', prompt: '写一段长文，用来测试滚动打断和气泡撑开。' },
  { icon: Terminal, title: '给一段实现', prompt: '用 TypeScript 解释 useChatScroll 和流式 fetch 该怎么拆。' },
  { icon: Sparkles, title: '打个招呼', prompt: '你好，介绍一下这个聊天界面能做什么。' },
]

/**
 * ChatWindow
 *
 * Animation notes:
 * 1. Scroll — custom rAF loop + cubic-bezier(0.25, 0.1, 0.25, 1).
 *    Wheel-up sets isAtBottom=false and cancels the rAF; streaming
 *    cannot write scrollTop after that.
 * 2. Bubble height — ResizeObserver measures the inner node; Framer
 *    Motion springs the outer height (never raw height:auto).
 * 3. Presence — AnimatePresence/popLayout fades swapped bubbles on
 *    edit/regenerate so the list does not flash empty.
 */
export function ChatWindow() {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)

  const { isAtBottom, unreadCount, scrollToBottom, bumpUnread } = useChatScroll(
    scrollerRef,
    sentinelRef,
  )

  const onUserMessage = useCallback(() => {
    scrollToBottom('send')
  }, [scrollToBottom])

  const onAssistantDelta = useCallback(() => {
    scrollToBottom('follow')
  }, [scrollToBottom])

  const onAssistantCreatedWhileDetached = useCallback(() => {
    bumpUnread()
    scrollToBottom('follow')
  }, [bumpUnread, scrollToBottom])

  const { messages, isStreaming, send, stop, regenerate, editUserMessage, reset } = useChatStream({
    onUserMessage,
    onAssistantDelta,
    onAssistantCreatedWhileDetached,
  })

  const empty = messages.length === 0

  const threads = useMemo(
    () => [
      { id: 'current', title: '当前会话', active: true },
      { id: 'scroll', title: '滚动冻结实验' },
      { id: 'hooks', title: '流式渲染拆分' },
    ],
    [],
  )

  return (
    <div className="flex h-full min-h-0 bg-canvas text-zinc-100">
      <aside className="hidden w-[260px] shrink-0 flex-col border-r border-line bg-sidebar p-3 md:flex">
        <button
          type="button"
          onClick={reset}
          className="mb-4 flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm font-medium text-zinc-100 transition hover:border-accent/40 hover:bg-accent-soft"
        >
          <MessageSquarePlus className="h-4 w-4 text-accent" />
          新对话
        </button>
        <div className="px-2 pb-2 text-[11px] uppercase tracking-[0.18em] text-zinc-500">历史</div>
        <div className="space-y-1">
          {threads.map((thread) => (
            <button
              key={thread.id}
              type="button"
              onClick={thread.active ? undefined : reset}
              className={`w-full truncate rounded-xl px-3 py-2 text-left text-sm ${
                thread.active ? 'bg-white/10 text-zinc-100' : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
              }`}
            >
              {thread.title}
            </button>
          ))}
        </div>
        <div className="mt-auto rounded-2xl border border-white/10 bg-white/5 p-3 text-xs leading-5 text-zinc-400">
          演示数据全部走本地 Mock Stream。向上滚动即可冻结跟随。
        </div>
      </aside>

      <section className="relative flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-xs font-bold">
              L
            </div>
            <div>
              <div className="text-sm font-medium">Lumina</div>
              <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                <span className={`h-1.5 w-1.5 rounded-full ${isStreaming ? 'bg-accent animate-pulse' : 'bg-emerald-400'}`} />
                {isStreaming ? '正在生成' : 'Mock Stream · 60fps'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={reset}
            className="rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-400 hover:text-zinc-200 md:hidden"
          >
            新对话
          </button>
        </header>

        <div className="relative min-h-0 flex-1">
          <div
            ref={scrollerRef}
            tabIndex={0}
            className="chat-scroll h-full overflow-y-auto overflow-x-hidden outline-none"
          >
            {empty ? (
              <EmptyState onPick={send} />
            ) : (
              <MessageList messages={messages} onRegenerate={regenerate} onEdit={editUserMessage} />
            )}
            <div ref={sentinelRef} className="h-px w-full" aria-hidden />
            <div className="h-4" />
          </div>

          <ScrollToBottomButton
            visible={!isAtBottom && !empty}
            unreadCount={unreadCount}
            onClick={() => scrollToBottom('button')}
          />
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-[88px] h-16 bg-gradient-to-t from-canvas to-transparent" />
        <InputArea streaming={isStreaming} onSend={send} onStop={stop} />
      </section>
    </div>
  )
}

function EmptyState({ onPick }: { onPick: (prompt: string) => void }) {
  return (
    <div className="mx-auto flex min-h-[70%] max-w-3xl flex-col items-center justify-center px-4 pt-16">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
        className="mb-8 text-center"
      >
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-3xl bg-accent text-xl font-semibold text-white">
          L
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">今天想聊点什么？</h1>
        <p className="mt-2 text-sm text-zinc-500">对标 ChatGPT / Claude 的滚动与流式体验，数据为本地 mock。</p>
      </motion.div>
      <div className="grid w-full gap-3 sm:grid-cols-3">
        <AnimatePresence>
          {STARTERS.map((starter, index) => (
            <motion.button
              key={starter.title}
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 * index, duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
              onClick={() => onPick(starter.prompt)}
              className="rounded-2xl border border-white/10 bg-white/5 p-4 text-left transition hover:border-accent/40 hover:bg-accent-soft"
            >
              <starter.icon className="mb-3 h-4 w-4 text-accent" />
              <div className="text-sm font-medium">{starter.title}</div>
              <div className="mt-1 line-clamp-2 text-xs leading-5 text-zinc-500">{starter.prompt}</div>
            </motion.button>
          ))}
        </AnimatePresence>
      </div>
    </div>
  )
}
