import { axiosClient } from '../../../../api/axiosClient'
import type {
  CashierReservation,
  ReservationAreaOption,
  ReservationAvailability,
  ReservationFilterStatus,
  ReservationPageResult,
} from '../types/types'

type ApiResponse<T> = {
  isSuccess: boolean
  message?: string | null
  result: T
}

function unwrap<T>(data: ApiResponse<T>, fallback: string): T {
  if (!data.isSuccess) throw new Error(data.message || fallback)
  return data.result
}

export async function getCashierReservations(
  params: {
    restaurantId: string
    status?: ReservationFilterStatus
    from?: string
    to?: string
    page: number
    pageSize: number
  },
  signal?: AbortSignal,
): Promise<ReservationPageResult> {
  const { status, ...rest } = params
  const { data } = await axiosClient.get<ApiResponse<ReservationPageResult>>(
    '/reservations',
    {
      params: {
        ...rest,
        status: status && status !== 'All' ? status : undefined,
      },
      signal,
    },
  )
  return unwrap(data, 'Không thể tải danh sách đặt bàn.')
}

export async function getReservationAreas(
  restaurantId: string,
  signal?: AbortSignal,
): Promise<ReservationAreaOption[]> {
  const map = new Map<string, string>()

  for (let page = 1; ; page++) {
    const { data } = await axiosClient.get<
      ApiResponse<{
        items: Array<{ areaId: string; areaName: string }>
        totalCount: number
        pageSize: number
      }>
    >('/tables/service', {
      params: { restaurantId, page, pageSize: 100 },
      signal,
    })
    const result = unwrap(data, 'Không thể tải danh sách khu vực bàn.')
    for (const item of result.items) {
      if (item.areaId && !map.has(item.areaId)) {
        map.set(item.areaId, item.areaName)
      }
    }
    if (!result.items.length || page * result.pageSize >= result.totalCount) {
      return [...map.entries()]
        .map(([areaId, areaName]) => ({ areaId, areaName }))
        .sort((a, b) => a.areaName.localeCompare(b.areaName, 'vi'))
    }
  }
}

export async function getReservationAvailability(
  params: {
    restaurantId: string
    areaId: string
    partySize: number
    startAt: string
  },
  signal?: AbortSignal,
): Promise<ReservationAvailability> {
  const { data } = await axiosClient.get<ApiResponse<ReservationAvailability>>(
    '/reservations/availability',
    { params, signal },
  )
  return unwrap(data, 'Không thể kiểm tra tình trạng bàn trống.')
}

export async function confirmReservation(
  reservationId: string,
  tableIds: string[],
): Promise<CashierReservation> {
  const { data } = await axiosClient.post<ApiResponse<CashierReservation>>(
    `/reservations/${reservationId}/confirm`,
    { tableIds },
  )
  return unwrap(data, 'Không thể xác nhận đặt bàn.')
}

export async function rejectReservation(
  reservationId: string,
): Promise<CashierReservation> {
  const { data } = await axiosClient.post<ApiResponse<CashierReservation>>(
    `/reservations/${reservationId}/reject`,
  )
  return unwrap(data, 'Không thể từ chối yêu cầu đặt bàn.')
}

export async function updateReservation(
  reservationId: string,
  payload: { startAt: string; tableIds: string[] },
): Promise<CashierReservation> {
  const { data } = await axiosClient.put<ApiResponse<CashierReservation>>(
    `/reservations/${reservationId}`,
    payload,
  )
  return unwrap(data, 'Không thể cập nhật lịch đặt bàn.')
}

export async function checkInReservation(
  reservationId: string,
): Promise<CashierReservation> {
  const { data } = await axiosClient.post<ApiResponse<CashierReservation>>(
    `/reservations/${reservationId}/check-in`,
  )
  return unwrap(data, 'Không thể ghi nhận khách nhận bàn.')
}

export async function cancelReservation(
  reservationId: string,
): Promise<CashierReservation> {
  const { data } = await axiosClient.post<ApiResponse<CashierReservation>>(
    `/reservations/${reservationId}/cancel`,
  )
  return unwrap(data, 'Không thể hủy đặt bàn.')
}
