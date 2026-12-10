import { axiosClient } from '../../../../api/axiosClient'
import type {
  BillPaymentCollectionsResponse,
  CollectionPreview,
  PaymentCollection,
} from '../types/splitCollection'

type ApiResponse<T> = {
  isSuccess: boolean
  message?: string | null
  result: T
}

export async function returnSessionItem(
  restaurantId: string,
  tableSessionId: string,
  payload: { orderItemId: string; quantity: number; reason: string },
  requestId: string,
) {
  const { data } = await axiosClient.post<ApiResponse<{ status: string }>>(
    `/table-sessions/${tableSessionId}/cancellation-requests/staff-return`,
    payload,
    {
      headers: {
        'X-Restaurant-Id': restaurantId,
        'Idempotency-Key': requestId,
      },
      timeout: 50_000,
    },
  )
  if (!data.isSuccess) {
    throw new Error(data.message || 'Không thể trả lại món.')
  }
  return data.result
}

export type SplitCollectionRequest = {
  cashShiftId: string
  billIds: string[]
  items: { billId: string; billLineId: string; quantity: number }[]
}

export async function getBillSplitCollections(
  restaurantId: string,
  billId: string,
  signal?: AbortSignal,
) {
  const { data } = await axiosClient.get<ApiResponse<BillPaymentCollectionsResponse>>(
    `/restaurants/${restaurantId}/payment-collections/bills/${billId}`,
    {
      headers: { 'X-Restaurant-Id': restaurantId },
      signal,
    },
  )
  if (!data.isSuccess || !data.result) {
    throw new Error(data.message || 'Không thể tải danh sách phần tách hóa đơn.')
  }
  return data.result
}

export async function previewSplitCollection(
  restaurantId: string,
  body: SplitCollectionRequest,
  signal?: AbortSignal,
) {
  const { data } = await axiosClient.post<ApiResponse<CollectionPreview>>(
    `/restaurants/${restaurantId}/payment-collections/preview`,
    body,
    {
      headers: { 'X-Restaurant-Id': restaurantId },
      signal,
    },
  )
  if (!data.isSuccess || !data.result) {
    throw new Error(data.message || 'Không thể tạm tính phần tách.')
  }
  return data.result
}

export async function createSplitCollection(
  restaurantId: string,
  body: SplitCollectionRequest,
  requestId: string,
) {
  const { data } = await axiosClient.post<ApiResponse<PaymentCollection>>(
    `/restaurants/${restaurantId}/payment-collections`,
    body,
    {
      headers: {
        'X-Restaurant-Id': restaurantId,
        'Idempotency-Key': requestId,
      },
      timeout: 50_000,
    },
  )
  if (!data.isSuccess || !data.result) {
    throw new Error(data.message || 'Không thể tạo phần tách hóa đơn.')
  }
  return data.result
}

export async function cancelSplitCollection(
  restaurantId: string,
  collectionId: string,
) {
  const { data } = await axiosClient.post<ApiResponse<PaymentCollection>>(
    `/restaurants/${restaurantId}/payment-collections/${collectionId}/cancel`,
    undefined,
    {
      headers: { 'X-Restaurant-Id': restaurantId },
      timeout: 50_000,
    },
  )
  if (!data.isSuccess || !data.result) {
    throw new Error(data.message || 'Không thể hủy phần tách hóa đơn.')
  }
  return data.result
}

export async function paySplitCollectionCash(
  restaurantId: string,
  collectionId: string,
  cashShiftId: string,
  cashReceived: number,
  requestId: string,
) {
  const { data } = await axiosClient.post<ApiResponse<PaymentCollection>>(
    `/restaurants/${restaurantId}/payment-collections/${collectionId}/payments/cash`,
    { cashShiftId, cashReceived },
    {
      headers: {
        'X-Restaurant-Id': restaurantId,
        'Idempotency-Key': requestId,
      },
      timeout: 50_000,
    },
  )
  if (!data.isSuccess || !data.result) {
    throw new Error(data.message || 'Không thể thu tiền mặt phần tách.')
  }
  return data.result
}

export async function createSplitCollectionPayOs(
  restaurantId: string,
  collectionId: string,
  cashShiftId: string,
  requestId: string,
) {
  const { data } = await axiosClient.post<ApiResponse<PaymentCollection>>(
    `/restaurants/${restaurantId}/payment-collections/${collectionId}/payments/payos`,
    { cashShiftId },
    {
      headers: {
        'X-Restaurant-Id': restaurantId,
        'Idempotency-Key': requestId,
      },
      timeout: 50_000,
    },
  )
  if (!data.isSuccess || !data.result) {
    throw new Error(data.message || 'Không thể tạo QR PayOS cho phần tách.')
  }
  return data.result
}

export async function reconcileSplitCollectionPayOs(
  restaurantId: string,
  collectionId: string,
) {
  const { data } = await axiosClient.post<ApiResponse<PaymentCollection>>(
    `/restaurants/${restaurantId}/payment-collections/${collectionId}/reconcile`,
    undefined,
    {
      headers: { 'X-Restaurant-Id': restaurantId },
      timeout: 50_000,
    },
  )
  if (!data.isSuccess || !data.result) {
    throw new Error(data.message || 'Không thể đối soát PayOS phần tách.')
  }
  return data.result
}

export async function cancelSplitCollectionQr(
  restaurantId: string,
  collectionId: string,
) {
  const { data } = await axiosClient.post<ApiResponse<PaymentCollection>>(
    `/restaurants/${restaurantId}/payment-collections/${collectionId}/payments/payos/cancel`,
    undefined,
    {
      headers: { 'X-Restaurant-Id': restaurantId },
      timeout: 50_000,
    },
  )
  if (!data.isSuccess || !data.result) {
    throw new Error(data.message || 'Không thể hủy QR PayOS phần tách.')
  }
  return data.result
}
