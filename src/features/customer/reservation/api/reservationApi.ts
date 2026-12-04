import axios from 'axios'
import { axiosClient } from '../../../../api/axiosClient'
import type { ReservationFormValues } from '../schemas/reservationSchema'
import { reservationRequest } from '../utils/reservationRequest'

export type CreatedReservation = {
  reservationId: string
  restaurantId: string
  restaurantName: string
  status: string
  contactName: string
  phone: string
  partySize: number
  startAt: string
  endAt: string
  holdUntil?: string | null
  assignedAreaName?: string | null
  assignedTableCodes?: string[]
  confirmedAt?: string | null
  cancelledAt?: string | null
}

export type MyReservationsPageResult = {
  items: CreatedReservation[]
  totalCount: number
  page: number
  pageSize: number
}

export async function createReservation(values: ReservationFormValues) {
  const { data } = await axiosClient.post<{
    isSuccess: boolean
    message?: string
    result: CreatedReservation
  }>('/reservations', reservationRequest(values))
  if (!data.isSuccess || !data.result?.reservationId)
    throw new Error(data.message || 'Không thể gửi yêu cầu đặt bàn.')
  return data.result
}

export async function getMyReservations(
  page: number,
  pageSize: number,
  signal?: AbortSignal,
  status?: string,
) {
  const { data } = await axiosClient.get<{
    isSuccess: boolean
    message?: string
    result: MyReservationsPageResult
  }>('/customers/me/reservations', {
    params: { page, pageSize, status: status || undefined },
    signal,
  })
  if (!data.isSuccess || !Array.isArray(data.result?.items))
    throw new Error(data.message || 'Không thể tải danh sách đặt bàn.')
  return data.result
}

export async function cancelMyReservation(reservationId: string) {
  const { data } = await axiosClient.post<{
    isSuccess: boolean
    message?: string
    result?: CreatedReservation
  }>(`/customers/me/reservations/${reservationId}/cancel`)
  if (!data.isSuccess || !data.result)
    throw new Error(data.message || 'Không thể hủy yêu cầu đặt bàn.')
  return data.result
}

export function reservationError(error: unknown) {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message
    if (typeof message === 'string' && message.trim()) return message
    if (error.response?.status === 401)
      return 'Vui lòng đăng nhập tài khoản khách hàng để đặt bàn.'
    return error.response
      ? 'Không thể gửi yêu cầu. Vui lòng kiểm tra lại thông tin.'
      : 'Chưa nhận được phản hồi từ nhà hàng. Vui lòng liên hệ nhà hàng để kiểm tra trước khi gửi lại.'
  }
  return error instanceof Error ? error.message : 'Không thể gửi yêu cầu đặt bàn.'
}
