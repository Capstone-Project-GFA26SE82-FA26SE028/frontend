import { isAxiosError } from 'axios'
import { axiosClient } from '../../../../api/axiosClient'
import type { JointBill, JointBillInput } from '../types/jointBill'
import type { BillPayOsPayment } from '../types/types'
import { getBillPayOsPayment } from './billApi'

type Response = {
  isSuccess: boolean
  message?: string
  result: JointBill | null
}

async function jointBillRequest(
  restaurantId: string,
  path = '',
  options: {
    method?: 'GET' | 'POST'
    data?: JointBillInput & { previewToken?: string }
    signal?: AbortSignal
    requestId?: string
  } = {},
) {
  const { data } = await axiosClient.request<Response>({
    url: `/restaurants/${restaurantId}/joint-bills${path}`,
    method: options.method ?? 'POST',
    data: options.data,
    signal: options.signal,
    timeout: 50_000,
    headers: {
      'X-Restaurant-Id': restaurantId,
      'Idempotency-Key': options.requestId,
    },
  })
  if (!data.isSuccess || !data.result) throw new Error(data.message || 'Không thể xử lý hóa đơn chung.')
  return data.result
}

export function previewJointBill(restaurantId: string, data: JointBillInput, signal: AbortSignal) {
  return jointBillRequest(restaurantId, '/preview', { data, signal })
}

export async function createJointBill(
  restaurantId: string,
  data: JointBillInput & { previewToken: string },
  requestId: string,
) {
  try {
    return await jointBillRequest(restaurantId, '', { data, requestId })
  } catch (error) {
    const result = isAxiosError<Response>(error) ? error.response?.data.result : null
    if (result?.code === 'PreviewChanged' && result.preview?.previewToken) return result
    throw error
  }
}

export function getJointBill(restaurantId: string, id: string, signal: AbortSignal) {
  return jointBillRequest(restaurantId, `/${id}`, { method: 'GET', signal })
}

export function updateJointBill(restaurantId: string, id: string, action: 'print' | 'recall' | 'cancel') {
  return jointBillRequest(restaurantId, `/${id}/${action}`)
}

export async function reconcileJointBillPayOs(restaurantId: string, billId: string, billCode: string) {
  const signal = new AbortController().signal
  for (let page = 1; ; page++) {
    const response = await axiosClient.get<{
      isSuccess: boolean
      message?: string
      result: { items: { id: string; billId: string | null }[]; totalCount: number; pageSize: number }
    }>(`/restaurants/${restaurantId}/payments`, {
      headers: { 'X-Restaurant-Id': restaurantId },
      params: { search: billCode, method: 'BankTransfer', page, pageSize: 20 },
    })
    if (!response.data.isSuccess || !response.data.result)
      throw new Error(response.data.message || 'Không thể tải giao dịch của hóa đơn.')

    const { items, totalCount, pageSize } = response.data.result
    for (const row of items) {
      if (row.billId !== billId) continue
      const payment = await getBillPayOsPayment(row.id, signal)
      if (payment.status === 'Paid') return payment
      if (payment.isVerifiedZero) continue
      const { data } = await axiosClient.post<{
        isSuccess: boolean
        message?: string
        result: BillPayOsPayment
      }>(`/payments/${row.id}/payos/reconcile`, undefined, { timeout: 50_000 })
      if (!data.isSuccess || !data.result)
        throw new Error(data.message || 'Không thể đối soát giao dịch PayOS.')
      return data.result
    }
    if (!items.length || page * pageSize >= totalCount) break
  }
  return null
}
