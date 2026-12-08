import { axiosClient } from '../../../../api/axiosClient'
import type { BillLoyaltyCustomer, BillPayOsPayment, CashierBill, CashierVoucher } from '../types/types'

export async function createBillPayOsPayment(
  billId: string,
  checkoutId: string,
  cashShiftId: string,
  requestKey: string,
) {
  const { data } = await axiosClient.post<{
    isSuccess: boolean
    message?: string | null
    result: BillPayOsPayment
  }>(`/bills/${billId}/payments/payos`, { checkoutId, cashShiftId }, {
    headers: { 'Idempotency-Key': requestKey },
  })
  if (!data.isSuccess) throw new Error(data.message || 'Không thể tạo QR PayOS.')
  return data.result
}

export async function getBillPayOsPayment(paymentId: string, signal: AbortSignal) {
  const { data } = await axiosClient.get<{
    isSuccess: boolean
    message?: string | null
    result: BillPayOsPayment
  }>(`/payments/${paymentId}/payos`, { signal })
  if (!data.isSuccess) throw new Error(data.message || 'Không thể kiểm tra giao dịch PayOS.')
  return data.result
}

export async function prepareCashierBill(
  tableSessionId: string,
  checkoutId: string,
) {
  const { data } = await axiosClient.post<{
    isSuccess: boolean
    message?: string | null
    result: { bill: CashierBill & { billId: string } }
  }>(`/table-sessions/${tableSessionId}/payment-requests/${checkoutId}/prepare`)
  if (!data.isSuccess) throw new Error(data.message || 'Không thể lập hóa đơn.')
  return data.result.bill
}

export async function presentBillAtCounter(tableSessionId: string, checkoutId: string) {
  const { data } = await axiosClient.post<{
    isSuccess: boolean
    message?: string | null
    result: { checkoutStatus: string; presentedAt: string | null }
  }>(`/table-sessions/${tableSessionId}/checkout/${checkoutId}/present-at-counter`)
  if (!data.isSuccess || !data.result?.presentedAt)
    throw new Error(data.message || 'Chưa xác nhận được việc giao phiếu.')
  return data.result
}

export async function recallBill(tableSessionId: string, checkoutId: string) {
  const { data } = await axiosClient.post<{
    isSuccess: boolean
    message?: string | null
    result: { checkoutStatus: string; presentedAt: string | null }
  }>(
    '/table-sessions/' + tableSessionId + '/checkout/' + checkoutId + '/recall',
    undefined,
    { timeout: 50_000 },
  )
  if (!data.isSuccess || data.result?.checkoutStatus !== 'Prepared' || data.result.presentedAt !== null)
    throw new Error(data.message || 'Chưa xác nhận được việc thu hồi phiếu.')
}

export async function cancelSingleBill(restaurantId: string, tableSessionId: string, checkoutId: string) {
  const { data } = await axiosClient.post<{
    isSuccess: boolean
    message?: string
    result: {
      status: 'Cancelled' | 'Cancelling'
      billStatus: string
      checkoutStatus: string
      orderingReopened: boolean
      canPreview: boolean
    }
  }>(`/table-sessions/${tableSessionId}/checkout/${checkoutId}/cancel-bill`, undefined, {
    headers: { 'X-Restaurant-Id': restaurantId },
    timeout: 50_000,
  })
  if (!data.isSuccess || !data.result)
    throw new Error(data.message || 'Chưa xác nhận được kết quả hủy hóa đơn.')
  return data.result
}

export async function getCashierBill(billId: string, signal: AbortSignal) {
  const { data } = await axiosClient.get<{
    isSuccess: boolean
    message?: string | null
    result: CashierBill
  }>(`/bills/${billId}`, { signal })
  if (!data.isSuccess) throw new Error(data.message || 'Không thể tải hóa đơn.')
  return data.result
}

export async function saveBillLoyaltyPhone(billId: string, phoneNumber: string) {
  const { data } = await axiosClient.post<{
    isSuccess: boolean
    message?: string | null
    result: CashierBill
  }>(`/bills/${billId}/customer`, { phoneNumber })
  if (!data.isSuccess) {
    throw new Error(data.message || 'Không thể gán khách vào hóa đơn.')
  }
  return data.result
}

export async function applyBillVoucher(billId: string, voucherCode: string) {
  const { data } = await axiosClient.post<{ isSuccess: boolean; message?: string; result: CashierBill }>(
    `/bills/${billId}/voucher`,
    { voucherCode },
  )
  if (!data.isSuccess || !data.result) throw new Error(data.message || 'Không thể áp dụng mã.')
  return data.result
}

export async function removeBillVoucher(billId: string, voucherId: string) {
  const { data } = await axiosClient.delete<{ isSuccess: boolean; message?: string; result: CashierBill }>(
    `/bills/${billId}/voucher/${voucherId}`,
  )
  if (!data.isSuccess || !data.result) throw new Error(data.message || 'Không thể gỡ mã.')
  return data.result
}
export async function getCashierVouchers(restaurantId: string, page: number, signal: AbortSignal) {
  const { data } = await axiosClient.get<{
    isSuccess: boolean
    message?: string
    result: { items: CashierVoucher[]; totalCount: number; page: number; pageSize: number }
  }>('/vouchers', {
    headers: { 'x-restaurant-id': restaurantId },
    params: { isActive: true, page, pageSize: 10 },
    signal,
  })
  if (!data.isSuccess || !data.result) throw new Error(data.message || 'Không thể tải danh sách mã.')
  return data.result
}

export async function getBillLoyalty(billId: string, signal: AbortSignal) {
  const { data } = await axiosClient.get<{
    isSuccess: boolean
    message?: string | null
    result: BillLoyaltyCustomer | null
  }>(`/bills/${billId}/loyalty`, { signal })
  if (!data.isSuccess) throw new Error(data.message || 'Không thể tải thông tin thành viên.')
  return data.result
}

export async function redeemBillPoints(billId: string, points: number) {
  const { data } = await axiosClient.post<{
    isSuccess: boolean
    message?: string | null
    result: CashierBill
  }>(`/bills/${billId}/loyalty/redeem`, { points })
  if (!data.isSuccess || !data.result) throw new Error(data.message || 'Không thể đổi điểm trên hóa đơn.')
  return data.result
}

export async function removeBillRedeemedPoints(billId: string) {
  const { data } = await axiosClient.delete<{
    isSuccess: boolean
    message?: string | null
    result: CashierBill
  }>(`/bills/${billId}/loyalty/redeem`)
  if (!data.isSuccess || !data.result) throw new Error(data.message || 'Không thể hủy đổi điểm trên hóa đơn.')
  return data.result
}

export async function applyBillTierDiscount(billId: string) {
  const { data } = await axiosClient.post<{
    isSuccess: boolean
    message?: string | null
    result: CashierBill
  }>(`/bills/${billId}/loyalty/tier-discount`)
  if (!data.isSuccess || !data.result) throw new Error(data.message || 'Không thể áp dụng ưu đãi hạng.')
  return data.result
}

export async function removeBillTierDiscount(billId: string) {
  const { data } = await axiosClient.delete<{
    isSuccess: boolean
    message?: string | null
    result: CashierBill
  }>(`/bills/${billId}/loyalty/tier-discount`)
  if (!data.isSuccess || !data.result) throw new Error(data.message || 'Không thể gỡ ưu đãi hạng.')
  return data.result
}
