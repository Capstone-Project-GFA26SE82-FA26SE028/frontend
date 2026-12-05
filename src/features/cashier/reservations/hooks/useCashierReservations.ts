import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { cashShiftError } from '../../shifts/api/cashShiftApi'
import {
  cancelReservation,
  checkInReservation,
  confirmReservation,
  getCashierReservations,
  getReservationAreas,
  getReservationAvailability,
  rejectReservation,
  updateReservation,
} from '../api/cashierReservationApi'
import type { ReservationFilterStatus } from '../types/types'
import { buildDateFilterRange } from '../utils/reservationHelpers'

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
    refetchInterval: 60_000,
  })

  const areas = useQuery({
    queryKey: ['cashier', 'reservation-areas', restaurantId],
    queryFn: ({ signal }) => getReservationAreas(restaurantId, signal),
    enabled: !!restaurantId,
    retry: false,
    staleTime: 60_000,
  })

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: baseKey })
    void queryClient.invalidateQueries({
      queryKey: ['cashier', 'reservation-availability', restaurantId],
    })
  }

  const confirm = useMutation({
    mutationFn: ({
      reservationId,
      tableIds,
    }: {
      reservationId: string
      tableIds: string[]
    }) => confirmReservation(reservationId, tableIds),
    onSuccess: (updated) => {
      toast.success(
        `Đã xác nhận đặt bàn cho ${updated.contactName} (${updated.assignedTableCodes.join(', ')}).`,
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
      tableIds,
    }: {
      reservationId: string
      startAt: string
      tableIds: string[]
    }) => updateReservation(reservationId, { startAt, tableIds }),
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
      toast.success(`Khách ${updated.contactName} đã nhận bàn.`)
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
    areas,
    confirm,
    reject,
    update,
    checkIn,
    cancel,
  }
}

export function useReservationAvailability(
  restaurantId: string,
  areaId: string,
  partySize: number,
  startAt: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: [
      'cashier',
      'reservation-availability',
      restaurantId,
      areaId,
      partySize,
      startAt,
    ],
    queryFn: ({ signal }) =>
      getReservationAvailability(
        { restaurantId, areaId, partySize, startAt },
        signal,
      ),
    enabled: enabled && !!restaurantId && !!areaId && partySize > 0 && !!startAt,
    retry: false,
  })
}
