import axios from 'axios'
import { axiosClient } from '../../../../api/axiosClient'

import type {
  RefundAccount,
  RefundAccountValues,
  TakeawayDeliveryQuote,
  TakeawayDeliveryQuoteRequest,
  TakeawayOrder,
  TakeawayOrderRequest,
} from '../types/types'

type OrderResponse = { isSuccess: boolean; message?: string; result: TakeawayOrder }
type QuoteResponse = { isSuccess: boolean; message?: string; result: TakeawayDeliveryQuote }

function readOrder(data: OrderResponse) {
  if (!data.isSuccess || !data.result?.orderId)
    throw new Error(data.message || 'Không thể tải đơn mang đi.')
  return data.result
}

export async function createTakeawayOrder(restaurantId: string, request: TakeawayOrderRequest, key: string) {
  const { data } = await axiosClient.post<OrderResponse>(
    `/restaurants/${restaurantId}/takeaway-orders`,
    request,
    { headers: { 'Idempotency-Key': key } },
  )
  return readOrder(data)
}

export async function getTakeawayOrder(restaurantId: string, orderId: string, signal: AbortSignal) {
  const { data } = await axiosClient.get<OrderResponse>(
    `/restaurants/${restaurantId}/takeaway-orders/${orderId}`,
    { signal },
  )
  return readOrder(data)
}

export async function quoteTakeawayDelivery(restaurantId: string, request: TakeawayDeliveryQuoteRequest) {
  const { data } = await axiosClient.post<QuoteResponse>(
    `/restaurants/${restaurantId}/takeaway-orders/delivery-quote`,
    request,
  )
  if (!data.isSuccess || !data.result?.quotationId)
    throw new Error(data.message || 'Không thể báo giá giao hàng Lalamove.')
  return data.result
}

export function takeawayOrderError(error: unknown) {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message
    if (typeof message === 'string' && message.trim()) return message
    if (!error.response) return 'Kết nối bị gián đoạn. Bấm thử lại để tiếp tục yêu cầu vừa gửi.'
    return 'Không thể xử lý đơn mang đi. Vui lòng thử lại.'
  }
  return error instanceof Error ? error.message : 'Không thể xử lý đơn mang đi.'
}

type RefundAccountResponse = { isSuccess: boolean; message?: string; result: RefundAccount }

function readRefundAccount(data: RefundAccountResponse) {
  if (!data.isSuccess || !data.result)
    throw new Error(data.message || 'Không thể tải thông tin nhận hoàn tiền.')
  return data.result
}

export async function getRefundAccount(restaurantId: string, orderId: string, signal: AbortSignal) {
  const { data } = await axiosClient.get<RefundAccountResponse>(
    `/restaurants/${restaurantId}/takeaway-orders/${orderId}/refund/account`,
    { signal },
  )
  return readRefundAccount(data)
}

export async function saveRefundAccount(restaurantId: string, orderId: string, values: RefundAccountValues) {
  const { data } = await axiosClient.put<RefundAccountResponse>(
    `/restaurants/${restaurantId}/takeaway-orders/${orderId}/refund/account`,
    values,
  )
  const account = readRefundAccount(data)
  if (!account.submitted) throw new Error('Chưa xác nhận được thông tin đã gửi.')
  return account
}
