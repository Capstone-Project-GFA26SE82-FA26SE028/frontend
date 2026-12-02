import { axiosClient } from '../../../../api/axiosClient'
import type { BillingEntry, BillingQueue, BillingTab, CashierTable } from '../types/types'

export async function getBillingQueue(
  restaurantId: string,
  tab: BillingTab,
  params: {
    cashShiftId: string
    page: number
    pageSize: number
    search?: string
    areaId?: string
  },
  signal: AbortSignal,
) {
  const { data } = await axiosClient.get<{
    isSuccess: boolean
    message?: string | null
    result: BillingQueue
  }>(`/restaurants/${restaurantId}/payment-requests/${tab}`, { params, signal })
  if (!data.isSuccess)
    throw new Error(data.message || 'Không thể tải danh sách.')
  return data.result
}

type ServiceTable = CashierTable & { openSessionIds: string[] }
type Response<T> = { isSuccess: boolean; message?: string; result: T }

export async function getOpenCounterTables(restaurantId: string, signal: AbortSignal) {
  const sessions = new Map<string, CashierTable[]>()

  for (let page = 1; ; page++) {
    const { data } = await axiosClient.get<Response<{
      items: ServiceTable[]
      totalCount: number
      pageSize: number
    }>>('/tables/service', { params: { restaurantId, page, pageSize: 100 }, signal })
    if (!data.isSuccess) throw new Error(data.message || 'Không thể tải danh sách bàn.')

    for (const { openSessionIds, ...table } of data.result.items) {
      for (const id of openSessionIds) {
        sessions.set(id, [...(sessions.get(id) ?? []), table])
      }
    }
    if (!data.result.items.length || page * data.result.pageSize >= data.result.totalCount) return sessions
  }
}

export async function prepareCounterBill(sessionId: string, requestId: string) {
  const { data } = await axiosClient.post<Response<{
    checkoutId: string
    checkoutStatus: string
    bill: { billId: string; billNumber: string; status: string }
  }>>(`/table-sessions/${sessionId}/checkout/prepare-at-counter`, undefined, {
    headers: { 'Idempotency-Key': requestId },
  })
  if (!data.isSuccess || !data.result?.bill?.billId || data.result.bill.status !== 'Unpaid')
    throw new Error(data.message || 'Bàn này không có hóa đơn chờ thanh toán.')

  const { checkoutId, checkoutStatus, bill } = data.result
  return {
    checkoutId,
    status: checkoutStatus,
    billId: bill.billId,
    billCode: bill.billNumber,
  } satisfies Partial<BillingEntry>
}
