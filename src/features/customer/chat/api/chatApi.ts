import axios from 'axios'
import { axiosClient } from '../../../../api/axiosClient'
import type { ChatResponse, ChatTurn } from '../types/types'

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  timeout: 100000,
})

export async function sendChat(
  sessionId: string,
  message: string,
  history: ChatTurn[],
  signal: AbortSignal,
  takeaway = false,
  conversationContext?: string,
) {
  const { data } = await (takeaway ? axiosClient : client).post<ChatResponse>(
    `/ai/${takeaway ? "restaurants" : "table-sessions"}/${encodeURIComponent(sessionId)}/chat`,
    { message, history, conversationContext },
    { signal, timeout: 100_000, withCredentials: true },
  )
  if (!data.isSuccess)
    throw new Error(data.message || 'Không thể nhận câu trả lời.')
  if (
    typeof data.result?.answer !== 'string' ||
    !Array.isArray(data.result.items)
  )
    throw new Error('Phản hồi tư vấn không hợp lệ. Vui lòng thử lại.')
  return data.result
}

export function chatError(error: unknown, takeaway = false) {
  if (axios.isAxiosError(error)) {
    if (!error.response) return 'Không kết nối được trợ lý. Vui lòng thử lại.'
    const status = error.response.status
    if ([401, 403].includes(status))
      return takeaway ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' : 'Phiên bàn đã hết hạn. Vui lòng quét lại QR.'
    if (takeaway && status === 409) return 'Giỏ hàng hoặc thực đơn vừa thay đổi. Vui lòng tải lại giỏ hàng.'
    if (status === 429) return 'Trợ lý đang bận. Vui lòng thử lại sau.'
    if (status === 504) return 'Trợ lý trả lời quá lâu. Vui lòng thử lại.'
    if (status >= 500)
      return 'Dịch vụ tư vấn chưa sẵn sàng. Vui lòng thử lại sau.'
    return typeof error.response.data?.message === 'string'
      ? error.response.data.message
      : 'Không thể gửi câu hỏi.'
  }
  return error instanceof Error ? error.message : 'Không thể gửi câu hỏi.'
}
