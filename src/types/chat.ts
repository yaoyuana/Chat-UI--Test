export type Role = 'user' | 'assistant'
export type MessageStatus = 'pending' | 'streaming' | 'done' | 'error'

export interface ChatMessage {
  id: string
  role: Role
  content: string
  status: MessageStatus
  createdAt: number
}

export type ChatAction =
  | { type: 'hydrate'; messages: ChatMessage[] }
  | { type: 'add'; message: ChatMessage }
  | { type: 'append'; id: string; chunk: string }
  | { type: 'set-status'; id: string; status: MessageStatus }
  | { type: 'edit-and-truncate'; id: string; content: string }
  | { type: 'remove-after'; id: string }
  | { type: 'remove'; id: string }
  | { type: 'reset' }
