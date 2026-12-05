import { useEffect, useState } from 'react'
import { useAppSelector } from '../../../../app/hooks'
import { ReservationDetails } from '../components/ReservationDetails'
import { ReservationList } from '../components/ReservationList'
import { useCashierReservations } from '../hooks/useCashierReservations'
import type { ReservationFilterStatus } from '../types/types'

export function CashierReservationsPage() {
  const user = useAppSelector((state) => state.auth.session?.user)
  const restaurantId = user?.restaurantId ?? ''
  const [status, setStatus] = useState<ReservationFilterStatus>('Pending')
  const [dateFilter, setDateFilter] = useState('')
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState<string>()
  const [nowMs, setNowMs] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 15_000)
    return () => window.clearInterval(timer)
  }, [])

  const { list, areas, confirm, reject, update, checkIn, cancel } =
    useCashierReservations(
      restaurantId,
      user?.userId ?? '',
      status,
      dateFilter,
      page,
    )

  const items = list.data?.items ?? []
  const selected =
    items.find((item) => item.reservationId === selectedId) ?? items[0]

  return (
    <div className="flex min-h-0 w-full min-w-0 flex-col self-stretch py-2">
      {!restaurantId ? (
        <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          Chưa tìm thấy nhà hàng được phân công cho thu ngân.
        </p>
      ) : (
        <div className="grid min-h-0 flex-1 content-start gap-3 lg:grid-cols-[minmax(0,1fr)_440px] lg:grid-rows-[minmax(0,1fr)] lg:content-stretch 2xl:grid-cols-[minmax(0,1fr)_500px]">
          <ReservationList
            status={status}
            dateFilter={dateFilter}
            page={page}
            items={items}
            totalCount={list.data?.totalCount ?? 0}
            selectedId={selected?.reservationId}
            isPending={list.isPending}
            isError={list.isError}
            isFetching={list.isFetching}
            error={list.error}
            onStatusChange={(nextStatus) => {
              if (nextStatus === status) return
              setSelectedId(undefined)
              setPage(1)
              setStatus(nextStatus)
            }}
            onDateChange={(nextDate) => {
              setSelectedId(undefined)
              setPage(1)
              setDateFilter(nextDate)
            }}
            onPageChange={(nextPage) => {
              setSelectedId(undefined)
              setPage(nextPage)
            }}
            onRefresh={() => void list.refetch()}
            onSelect={setSelectedId}
          />
          <ReservationDetails
            selected={selected}
            areas={areas.data ?? []}
            areasError={areas.isError ? areas.error : undefined}
            nowMs={nowMs}
            listHasError={list.isError}
            confirm={confirm}
            reject={reject}
            update={update}
            checkIn={checkIn}
            cancel={cancel}
          />
        </div>
      )}
    </div>
  )
}
