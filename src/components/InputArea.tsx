import { useEffect, useRef, type KeyboardEvent } from 'react'
import { Square, ArrowUp } from 'lucide-react'

interface InputAreaProps {
  disabled?: boolean
  streaming: boolean
  onSend: (text: string) => void
  onStop: () => void
}

export function InputArea({ disabled, streaming, onSend, onStop }: InputAreaProps) {
  const ref = useRef<HTMLTextAreaElement>(null)

  const resize = () => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`
  }

  useEffect(() => {
    resize()
  }, [])

  const submit = () => {
    const value = ref.current?.value ?? ''
    if (!value.trim() || streaming) return
    onSend(value)
    if (ref.current) {
      ref.current.value = ''
      resize()
    }
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      submit()
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-5 pt-2">
      <div className="shadow-input relative rounded-[28px] border border-white/10 bg-[#1c1e24] focus-within:border-accent/50">
        <textarea
          ref={ref}
          rows={1}
          disabled={disabled}
          onInput={resize}
          onKeyDown={onKeyDown}
          placeholder="问任何问题，或试试「写一段长文」"
          className="max-h-[200px] min-h-[52px] w-full resize-none bg-transparent px-5 py-4 pr-14 text-[15px] leading-6 text-zinc-100 outline-none placeholder:text-zinc-500 disabled:opacity-50"
        />
        {streaming ? (
          <button
            type="button"
            onClick={onStop}
            className="absolute bottom-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-zinc-100 text-zinc-900 transition hover:scale-105"
            aria-label="停止生成"
            title="停止生成"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
          </button>
        ) : (
          <button
            type="button"
            onClick={submit}
            className="absolute bottom-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-accent text-white transition hover:scale-105 disabled:bg-zinc-700 disabled:text-zinc-400"
            aria-label="发送"
            title="发送"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        )}
      </div>
      <p className="mt-2 text-center text-[11px] text-zinc-500">
        Mock 流式通道 · Enter 发送 · Shift+Enter 换行
      </p>
    </div>
  )
}
