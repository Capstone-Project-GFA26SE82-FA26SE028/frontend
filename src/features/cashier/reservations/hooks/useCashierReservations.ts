import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { cashShiftError } from '../../shifts/api/cashShiftApi'
import {
  cancelReservation,
  checkInReservation,
  confirmReservation,
  getCashierReservations,
  rejectReservation,
  updateReservation,
} from '../api/cashierReservationApi'
import type { ReservationFilterStatus } from '../types/types'
import { buildDateFilterRange } from '../utils/reservationHelpers'
import { realtimePollInterval } from '../../../../lib/realtimeStatus'

export const RESERVATIONS_PAGE_SIZE = 20

export function useCashierReservations(
  restaurantId: string,
  userId: string,
  status: ReservationFilterStatus,
  dateFilter: string,
  page: number,
) {
  const queryClient = useQueryClient()
  const baseKey = ['cashier', 'reservations', restaurantId, userId]
  const range = buildDateFilterRange(dateFilter)

  const list = useQuery({
    queryKey: [...baseKey, status, dateFilter, page],
    queryFn: ({ signal }) =>
      getCashierReservations(
        {
          restaurantId,
          status,
          ...range,
          page,
          pageSize: RESERVATIONS_PAGE_SIZE,
        },
        signal,
      ),
    enabled: !!restaurantId,
    retry: false,
    refetchInterval: () => realtimePollInterval('staff', 60_000),
  })

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: baseKey })
  }

  const confirm = useMutation({
    mutationFn: ({
      reservationId,
    }: {
      reservationId: string
    }) => confirmReservation(reservationId),
    onSuccess: (updated) => {
      toast.success(
        `Đã xác nhận đặt bàn cho ${updated.contactName}.`,
      )
    },
    onError: (error) => {
      toast.error(cashShiftError(error))
    },
    onSettled: invalidateAll,
  })

  const reject = useMutation({
    mutationFn: (reservationId: string) => rejectReservation(reservationId),
    onSuccess: (updated) => {
      toast.info(`Đã từ chối yêu cầu đặt bàn của ${updated.contactName}.`)
    },
    onError: (error) => {
      toast.error(cashShiftError(error))
    },
    onSettled: invalidateAll,
  })

  const update = useMutation({
    mutationFn: ({
      reservationId,
      startAt,
    }: {
      reservationId: string
      startAt: string
    }) => updateReservation(reservationId, { startAt }),
    onSuccess: (updated) => {
      toast.success(`Đã cập nhật lịch đặt bàn của ${updated.contactName}.`)
    },
    onError: (error) => {
      toast.error(cashShiftError(error))
    },
    onSettled: invalidateAll,
  })

  const checkIn = useMutation({
    mutationFn: (reservationId: string) => checkInReservation(reservationId),
    onSuccess: (updated) => {
      toast.success(`Đã ghi nhận khách ${updated.contactName} đến nhà hàng.`)
    },
    onError: (error) => {
      toast.error(cashShiftError(error))
    },
    onSettled: invalidateAll,
  })

  const cancel = useMutation({
    mutationFn: (reservationId: string) => cancelReservation(reservationId),
    onSuccess: (updated) => {
      toast.info(`Đã hủy đặt bàn của ${updated.contactName}.`)
    },
    onError: (error) => {
      toast.error(cashShiftError(error))
    },
    onSettled: invalidateAll,
  })

  return {
    list,
    confirm,
    reject,
    update,
    checkIn,
    cancel,
  }
}
