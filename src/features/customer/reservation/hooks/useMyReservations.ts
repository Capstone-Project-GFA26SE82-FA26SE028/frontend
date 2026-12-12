import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAppSelector } from '../../../../app/hooks'
import { cancelMyReservation, getMyReservations } from '../api/reservationApi'

const pageSize = 10

export function useMyReservations() {
  const userId = useAppSelector((state) => state.auth.session?.user.userId)
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')

  const reservations = useQuery({
    queryKey: ['my-reservations', userId, status, page],
    queryFn: ({ signal }) => getMyReservations(page, pageSize, signal, status || undefined),
    enabled: !!userId,
    retry: false,
  })

  const cancellation = useMutation({
    mutationFn: (reservationId: string) => cancelMyReservation(reservationId),
    retry: false,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ['my-reservations', userId] }),
  })

  function changeStatus(nextStatus: string) {
    setStatus(nextStatus)
    setPage(1)
  }

  return {
    reservations,
    cancellation,
    page,
    setPage,
    status,
    changeStatus,
    hasNextPage:
      !!reservations.data &&
      reservations.data.page * reservations.data.pageSize < reservations.data.totalCount,
  }
}
