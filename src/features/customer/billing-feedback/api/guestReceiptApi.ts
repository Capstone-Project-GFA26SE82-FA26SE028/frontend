import axios from 'axios'
import type { GuestReceipt } from '../types/guestReceipt'

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  timeout: 15000,
})

type Response<T> = { isSuccess: boolean; message?: string; result: T }

function read<T>(data: Response<T>) {
  if (!data.isSuccess || !data.result) throw new Error(data.message || 'Không thể hoàn tất yêu cầu.')
  return data.result
}

function receiptPath(sessionId: string) {
  return '/table-sessions/' + encodeURIComponent(sessionId) + '/receipt'
}

export async function getGuestReceipt(sessionId: string, signal?: AbortSignal) {
  const { data } = await client.get<Response<GuestReceipt>>(receiptPath(sessionId), { signal })
  return read(data)
}

export async function submitGuestFeedback(
  sessionId: string,
  orderRef: string,
  star: number,
  comment: string,
  restaurantId?: string,
) {
  const { data } = await client.post<Response<{ accessToken: string }>>(
    receiptPath(sessionId) + '/orders/' + encodeURIComponent(orderRef) + '/feedback-access',
  )
  const { accessToken } = read(data)
  const headers: Record<string, string> = {
    'x-table-session-id': sessionId,
  }
  if (restaurantId) {
    headers['x-restaurant-id'] = restaurantId
  }
  const response = await client.post<Response<{ feedbackId: string }>>(
    '/feedbacks',
    {
      orderRef,
      accessToken,
      star,
      comment: comment.trim(),
    },
    { headers },
  )
  return read(response.data)
}

export function receiptError(error: unknown) {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status
    if (status === 401 || status === 403) return 'Quyền xem hóa đơn không còn hiệu lực. Vui lòng liên hệ nhân viên.'
    return error.response?.data?.message || 'Không thể kết nối. Vui lòng thử lại.'
  }
  return error instanceof Error ? error.message : 'Không thể hoàn tất yêu cầu.'
}
