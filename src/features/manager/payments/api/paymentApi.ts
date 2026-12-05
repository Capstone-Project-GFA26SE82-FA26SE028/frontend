import axios from 'axios'
import { axiosClient } from '../../../../api/axiosClient'
import type { PaymentListPage, PaymentListParams } from '../types/payment'

type ApiEnvelope<T> = {
  isSuccess: boolean
  message?: string | null
  result: T
}

export async function getPayments(
  params: PaymentListParams,
  signal?: AbortSignal,
): Promise<PaymentListPage> {
  const { restaurantId, ...query } = params
  const { data } = await axiosClient.get<ApiEnvelope<PaymentListPage>>(
    `/restaurants/${encodeURIComponent(restaurantId)}/payments`,
    {
      params: {
        page: query.page,
        pageSize: query.pageSize,
        search: query.search?.trim() || undefined,
        method: query.method || undefined,
        status: query.status || undefined,
        from: query.from || undefined,
        to: query.to || undefined,
      },
      signal,
    },
  )
  if (!data.isSuccess || !data.result) {
    throw new Error(data.message || 'Không thể tải danh sách thanh toán.')
  }
  return data.result
}

export async function getAllPaymentsForExport(
  params: Omit<PaymentListParams, 'page' | 'pageSize'>,
  signal?: AbortSignal,
) {
  const first = await getPayments({ ...params, page: 1, pageSize: 100 }, signal)
  const items = [...first.items]
  const totalPages = Math.ceil(first.totalCount / 100)
  for (let page = 2; page <= totalPages; page++) {
    const next = await getPayments({ ...params, page, pageSize: 100 }, signal)
    items.push(...next.items)
  }
  return items
}

export function paymentError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return 'Không kết nối được máy chủ. Vui lòng thử lại.'
    if (error.response.status === 403)
      return 'Tài khoản của bạn không có quyền xem danh sách thanh toán.'
    const message = error.response.data?.message
    if (typeof message === 'string' && message.trim()) return message
    return 'Không thể tải danh sách thanh toán. Vui lòng thử lại.'
  }
  return error instanceof Error
    ? error.message
    : 'Không thể tải danh sách thanh toán. Vui lòng thử lại.'
}
