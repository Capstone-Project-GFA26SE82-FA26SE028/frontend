import { axiosClient } from '../../../../api/axiosClient'
import type { CashierTakeawayOrder, TakeawayRefundAccount } from '../types/types'

type Response<T> = { isSuccess: boolean; message?: string; result: T }

export async function getTakeawayRefundAccount(restaurantId: string, orderId: string, signal: AbortSignal) {
  const { data } = await axiosClient.get<Response<TakeawayRefundAccount>>(
    `/restaurants/${restaurantId}/takeaway-orders/${orderId}/refund/account`, { signal },
  )
  if (!data.isSuccess || !data.result) throw new Error(data.message || 'Không thể tải tài khoản hoàn tiền.')
  return data.result
}

export async function verifyTakeawayRefund(
  restaurantId: string,
  orderId: string,
  file: File,
) {
  const form = new FormData()
  form.append('file', file)
  const { data } = await axiosClient.post<Response<CashierTakeawayOrder>>(
    `/restaurants/${restaurantId}/takeaway-orders/${orderId}/refund/verify`,
    form,
  )
  if (!data.isSuccess || data.result?.paymentStatus !== 'Refunded') {
    throw new Error(data.message || 'Chưa xác nhận được giao dịch hoàn tiền.')
  }
  return data.result
}
