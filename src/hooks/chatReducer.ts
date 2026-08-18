import type { ChatAction, ChatMessage } from '../types/chat'

export function chatReducer(state: ChatMessage[], action: ChatAction): ChatMessage[] {
  switch (action.type) {
    case 'hydrate':
      return action.messages
    case 'add':
      return [...state, action.message]
    case 'append':
      return state.map((message) =>
        message.id === action.id
          ? { ...message, content: message.content + action.chunk, status: 'streaming' }
          : message,
      )
    case 'set-status':
      return state.map((message) =>
        message.id === action.id ? { ...message, status: action.status } : message,
      )
    case 'edit-and-truncate': {
      const index = state.findIndex((message) => message.id === action.id)
      if (index < 0) return state
      const next = state.slice(0, index)
      next.push({ ...state[index], content: action.content, status: 'done' })
      return next
    }
    case 'remove-after': {
      const index = state.findIndex((message) => message.id === action.id)
      if (index < 0) return state
      return state.slice(0, index + 1)
    }
    case 'remove':
      return state.filter((message) => message.id !== action.id)
    case 'reset':
      return []
    default:
      return state
  }
}
