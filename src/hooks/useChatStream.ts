import { useCallback, useReducer, useRef, useState } from 'react'
import { nanoid } from 'nanoid'
import { chatReducer } from './chatReducer'
import type { ChatMessage } from '../types/chat'

interface UseChatStreamOptions {
  onUserMessage?: () => void
  onAssistantDelta?: () => void
  onAssistantCreatedWhileDetached?: () => void
}

async function readStream(
  body: ReadableStream<Uint8Array>,
  onChunk: (chunk: string) => void,
  signal: AbortSignal,
) {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  try {
    while (!signal.aborted) {
      const { done, value } = await reader.read()
      if (done) break
      const text = decoder.decode(value, { stream: true })
      if (text) onChunk(text)
    }
    const tail = decoder.decode()
    if (tail) onChunk(tail)
  } finally {
    try {
      reader.releaseLock()
    } catch {
      /* already released */
    }
  }
}

function isAbortError(error: unknown) {
  return (
    (error instanceof DOMException && error.name === 'AbortError') ||
    (error instanceof Error && error.name === 'AbortError')
  )
}

/**
 * Streaming chat transport: POST /api/chat, consume ReadableStream chunks,
 * and patch only the last assistant message. AbortController stops generation.
 */
export function useChatStream(options: UseChatStreamOptions = {}) {
  const [messages, dispatch] = useReducer(chatReducer, [])
  const [isStreaming, setIsStreaming] = useState(false)
  const messagesRef = useRef<ChatMessage[]>([])
  const abortRef = useRef<AbortController | null>(null)
  const generationRef = useRef(0)
  const optionsRef = useRef(options)

  messagesRef.current = messages
  optionsRef.current = options

  const stop = useCallback(() => {
    abortRef.current?.abort()
  }, [])

  const run = useCallback(async (history: ChatMessage[]) => {
    const generation = generationRef.current + 1
    generationRef.current = generation
    abortRef.current?.abort()

    const controller = new AbortController()
    abortRef.current = controller

    const assistantId = nanoid()
    dispatch({
      type: 'add',
      message: {
        id: assistantId,
        role: 'assistant',
        content: '',
        status: 'pending',
        createdAt: Date.now(),
      },
    })
    optionsRef.current.onAssistantCreatedWhileDetached?.()
    setIsStreaming(true)

    const isCurrent = () => generationRef.current === generation

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: history.map(({ role, content }) => ({ role, content })),
        }),
        signal: controller.signal,
      })

      if (!response.ok || !response.body) {
        throw new Error(`Stream failed (${response.status})`)
      }

      if (!isCurrent()) return
      dispatch({ type: 'set-status', id: assistantId, status: 'streaming' })

      await readStream(
        response.body,
        (chunk) => {
          if (!isCurrent()) return
          dispatch({ type: 'append', id: assistantId, chunk })
          optionsRef.current.onAssistantDelta?.()
        },
        controller.signal,
      )

      if (!isCurrent()) return
      dispatch({ type: 'set-status', id: assistantId, status: 'done' })
    } catch (error) {
      if (!isCurrent()) return
      if (isAbortError(error) || controller.signal.aborted) {
        dispatch({ type: 'set-status', id: assistantId, status: 'done' })
      } else {
        dispatch({ type: 'set-status', id: assistantId, status: 'error' })
      }
    } finally {
      if (!isCurrent()) return
      abortRef.current = null
      setIsStreaming(false)
    }
  }, [])

  const send = useCallback(
    (content: string) => {
      const trimmed = content.trim()
      if (!trimmed) return
      const user: ChatMessage = {
        id: nanoid(),
        role: 'user',
        content: trimmed,
        status: 'done',
        createdAt: Date.now(),
      }
      dispatch({ type: 'add', message: user })
      optionsRef.current.onUserMessage?.()
      void run([...messagesRef.current, user])
    },
    [run],
  )

  const regenerate = useCallback(
    (assistantId: string) => {
      const list = messagesRef.current
      const index = list.findIndex((message) => message.id === assistantId)
      if (index < 0) return
      const history = list.slice(0, index)
      const lastKept = history[history.length - 1]
      if (lastKept) dispatch({ type: 'remove-after', id: lastKept.id })
      else dispatch({ type: 'remove', id: assistantId })
      optionsRef.current.onUserMessage?.()
      void run(history)
    },
    [run],
  )

  const editUserMessage = useCallback(
    (id: string, content: string) => {
      const trimmed = content.trim()
      if (!trimmed) return
      const list = messagesRef.current
      const index = list.findIndex((message) => message.id === id)
      if (index < 0) return
      const history = list.slice(0, index).concat({
        ...list[index],
        content: trimmed,
        status: 'done',
      })
      dispatch({ type: 'edit-and-truncate', id, content: trimmed })
      optionsRef.current.onUserMessage?.()
      void run(history)
    },
    [run],
  )

  const reset = useCallback(() => {
    generationRef.current += 1
    abortRef.current?.abort()
    abortRef.current = null
    dispatch({ type: 'reset' })
    setIsStreaming(false)
  }, [])

  return {
    messages,
    isStreaming,
    send,
    stop,
    regenerate,
    editUserMessage,
    reset,
  }
}
