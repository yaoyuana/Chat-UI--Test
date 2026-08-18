import { mockChatResponse } from './chatStream'
import type { ChatMessage } from '../types/chat'

function urlOf(input: RequestInfo | URL) {
  if (typeof input === 'string') return input
  if (input instanceof URL) return input.href
  return input.url
}

function isChatRequest(input: RequestInfo | URL) {
  return /\/api\/chat\/?$/.test(urlOf(input).split('?')[0] ?? '')
}

/**
 * Intercept POST /api/chat so the UI always uses fetch + ReadableStream,
 * including on GitHub Pages where there is no backend.
 */
export function installMockChatFetch() {
  const nativeFetch = window.fetch.bind(window)

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    if (!isChatRequest(input)) return nativeFetch(input, init)

    const raw = typeof init?.body === 'string' ? init.body : ''
    let messages: Array<Pick<ChatMessage, 'role' | 'content'>> = []
    try {
      messages = JSON.parse(raw).messages ?? []
    } catch {
      messages = []
    }

    const signal = init?.signal ?? undefined
    return mockChatResponse(messages, signal ?? undefined)
  }
}
