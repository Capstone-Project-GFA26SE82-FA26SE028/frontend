import axios from 'axios'
import type {
  CustomerCancellationRequest,
  CustomerOrder,
  OrderResponse,
} from '../types/types'

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  timeout: 15000,
})

function path(sessionId: string) {
  return '/table-sessions/' + encodeURIComponent(sessionId) + '/orders'
}

function result<T>(data: OrderResponse<T>): T {
  if (!data.isSuccess)
    throw new Error(data.message || 'Unable to load your orders.')
  return data.result
}

export async function getCustomerOrders(
  sessionId: string,
  page: number,
  signal?: AbortSignal,
) {
  const { data } = await client.get<OrderResponse<CustomerOrder[]>>(
    path(sessionId),
    {
      params: { page, pageSize: 20 },
      signal,
    },
  )
  const orders = result(data)
  if (orders.some((order) => order.tableSessionId !== sessionId))
    throw new Error(
      'These orders belong to another table session. Scan your table QR again.',
    )
  return orders
}

export async function getCustomerOrder(
  sessionId: string,
  orderId: string,
  signal?: AbortSignal,
) {
  const { data } = await client.get<OrderResponse<CustomerOrder>>(
    path(sessionId) + '/' + encodeURIComponent(orderId),
    { signal },
  )
  const order = result(data)
  if (order.tableSessionId !== sessionId || order.orderId !== orderId)
    throw new Error(
      'This order does not match your table session. Reload and try again.',
    )
  return order
}

export async function getCustomerCancellationRequests(
  sessionId: string,
  signal?: AbortSignal,
) {
  const { data } = await client.get<
    OrderResponse<{ items: CustomerCancellationRequest[] }>
  >(
    '/table-sessions/' +
      encodeURIComponent(sessionId) +
      '/cancellation-requests',
    {
      params: { page: 1, pageSize: 100 },
      signal,
    },
  )
  return result(data).items
}

export async function requestCustomerItemCancellation(
  sessionId: string,
  payload: { orderItemId: string; quantity: number; reason: string },
  idempotencyKey: string,
) {
  const { data } = await client.post<
    OrderResponse<CustomerCancellationRequest>
  >(
    '/table-sessions/' +
      encodeURIComponent(sessionId) +
      '/cancellation-requests',
    payload,
    {
      headers: { 'Idempotency-Key': idempotencyKey },
    },
  )
  return result(data)
}

export function orderTrackingError(error: unknown) {
  if (axios.isAxiosError(error)) {
    if ([401, 403].includes(error.response?.status ?? 0))
      return 'Phiên bàn đã hết hạn. Vui lòng quét lại mã QR tại bàn.'
    if (!error.response)
      return 'Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.'
    if (error.response.status >= 500)
      return 'Hệ thống đặt món đang bận. Vui lòng thử lại sau.'
    return typeof error.response.data?.message === 'string'
      ? error.response.data.message
      : 'Không thể xử lý yêu cầu.'
  }
  return error instanceof Error ? error.message : 'Không thể xử lý yêu cầu.'
}
