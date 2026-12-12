import { isAxiosError } from 'axios'
import { axiosClient } from '../../../../api/axiosClient'
import type { JointBill, JointBillInput, SessionItemCollectionQuote } from '../types/jointBill'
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

export async function previewSessionItemCollection(
  restaurantId: string,
  input: JointBillInput,
  items: { orderItemRef: string; quantity: number }[],
  signal: AbortSignal,
) {
  const { data } = await axiosClient.post<Response>(
    `/restaurants/${restaurantId}/table-sessions/${input.primarySessionId}/item-collections/preview`,
    {
      cashShiftId: input.cashShiftId,
      phoneNumber: input.phoneNumber,
      confirmLoyaltyCustomer: input.confirmLoyaltyCustomer,
      voucherCode: input.voucherCode,
      returns: input.returns ?? [],
      items,
    },
    { signal, headers: { 'X-Restaurant-Id': restaurantId } },
  )
  const quote: SessionItemCollectionQuote | undefined = data.result?.preview.itemCollection
  if (!data.isSuccess || !quote) {
    throw new Error(data.message || 'Không thể xem tạm tính phần tách.')
  }
  if (typeof quote.previewToken !== 'string' || !quote.previewToken.trim()) {
    throw new Error('Máy chủ chưa trả mã xác nhận tạm tính phần tách. Vui lòng kiểm tra phiên bản backend.')
  }
  return quote
}

export async function createSessionItemCollection(
  restaurantId: string,
  input: JointBillInput,
  items: { orderItemRef: string; quantity: number }[],
  previewToken: string,
  requestId: string,
) {
  const { data } = await axiosClient.post<Response>(
    `/restaurants/${restaurantId}/table-sessions/${input.primarySessionId}/item-collections`,
    {
      cashShiftId: input.cashShiftId,
      phoneNumber: input.phoneNumber,
      confirmLoyaltyCustomer: input.confirmLoyaltyCustomer,
      voucherCode: input.voucherCode,
      returns: input.returns ?? [],
      items,
      previewToken,
    },
    { headers: { 'X-Restaurant-Id': restaurantId, 'Idempotency-Key': requestId } },
  )
  if (!data.isSuccess || !data.result?.itemCollectionDraft) {
    throw new Error(data.message || 'Không thể tạo phiếu tách.')
  }
  return data.result.itemCollectionDraft
}

export async function cancelSessionItemCollection(
  restaurantId: string,
  input: JointBillInput,
  collectionId: string,
) {
  await axiosClient.post<Response>(
    `/restaurants/${restaurantId}/table-sessions/${input.primarySessionId}/item-collections/${collectionId}/cancel`,
    { cashShiftId: input.cashShiftId },
    { headers: { 'X-Restaurant-Id': restaurantId } },
  )
}

type SplitPayment = {
  status: string
  code: string
  attempts: { status: string; methodCode: string; changeAmount?: number | null; qrCode?: string; reconciliationReason?: string }[]
}

export async function splitPayment(
  restaurantId: string,
  id: string,
  action: '' | 'payments/cash' | 'payments/payos' | 'payments/payos/cancel' | 'reconcile' = '',
  body?: { cashShiftId: string; cashReceived?: number },
  key?: string,
) {
  const { data } = await axiosClient.request<{ isSuccess: boolean; result?: SplitPayment; message?: string }>({
    url: `/restaurants/${restaurantId}/payment-collections/${id}${action ? '/' + action : ''}`,
    method: action ? 'POST' : 'GET',
    data: body,
    timeout: 50000,
    headers: { 'X-Restaurant-Id': restaurantId, 'Idempotency-Key': key },
  })
  if (!data.isSuccess || !data.result) throw new Error(data.message || 'Không thể kiểm tra phiếu tách.')
  return data.result
}
