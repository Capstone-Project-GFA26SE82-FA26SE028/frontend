import { useEffect, useRef, useState } from 'react'
import { chatError, sendChat } from '../api/chatApi'
import type { ChatMessage, ChatTurn } from '../types/types'

export function useChat(sessionId: string, takeaway = false) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const request = useRef<AbortController | null>(null)
  const history = useRef<{ sessionId: string; takeaway: boolean; turns: ChatTurn[] } | null>(null)
  const context = useRef<{ sessionId: string; takeaway: boolean; token: string; receivedAt: number } | null>(null)

  useEffect(() => () => request.current?.abort(), [])

  async function send(value = draft) {
    const message = value.trim()
    if (!message || message.length > 500 || request.current) return
    const controller = new AbortController()
    request.current = controller
    setPending(true)
    setError('')
    setDraft('')
    setMessages((current) => [...current, { role: 'user', content: message }])
    try {
      const currentContext = context.current
      const previous = history.current
      const turns = previous?.sessionId === sessionId && previous.takeaway === takeaway ? previous.turns : []
      const token = currentContext?.sessionId === sessionId && currentContext.takeaway === takeaway
        && Date.now() - currentContext.receivedAt < 29 * 60_000
        ? currentContext.token
        : undefined
      const answer = await sendChat(
        sessionId,
        message,
        turns,
        controller.signal,
        takeaway,
        token,
      )
      if (controller.signal.aborted) return
      context.current = answer.conversationContext
        ? { sessionId, takeaway, token: answer.conversationContext, receivedAt: Date.now() }
        : null
      const assistantHistory = answer.items.length > 0
        ? answer.items.map(({ itemName, price }) => `${itemName}: ${price ?? 'chưa có giá'}`).join('\n')
        : answer.answer
      history.current = {
        sessionId,
        takeaway,
        turns: [
          ...turns,
          { role: 'user' as const, content: message },
          { role: 'assistant' as const, content: assistantHistory.slice(0, 500) },
        ].slice(-4),
      }
      setMessages((current) => [
        ...current,
        {
          role: 'assistant',
          content: answer.answer,
          items: answer.items,
          searchLimited: answer.searchLimited,
        },
      ])
    } catch (cause) {
      if (controller.signal.aborted) return
      setError(chatError(cause, takeaway))
      setDraft(message)
    } finally {
      if (!controller.signal.aborted) {
        setPending(false)
        request.current = null
      }
    }
  }

  return { messages, draft, setDraft, pending, error, send }
}
