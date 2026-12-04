import { Badge } from '../../../../components/Badge/Badge'
import { Icon } from '../../../../components/Icon/Icon'
import { Pagination } from '../../../../components/Pagination/Pagination'
import { cashShiftError } from '../../shifts/api/cashShiftApi'
import { RESERVATIONS_PAGE_SIZE } from '../hooks/useCashierReservations'
import type {
  CashierReservation,
  ReservationFilterStatus,
} from '../types/types'
import {
  formatReservationWindow,
  reservationStatuses,
} from '../../../customer/reservation/utils/reservationDisplay'
import { getVietnamDateKey } from '../utils/reservationHelpers'

const statusTabs: ReadonlyArray<{
  status: ReservationFilterStatus
  label: string
}> = [
  { status: 'Pending', label: 'Chờ xác nhận' },
  { status: 'Confirmed', label: 'Đã xác nhận' },
  { status: 'CheckedIn', label: 'Đã nhận bàn' },
  { status: 'All', label: 'Tất cả' },
]

export function ReservationList({
  status,
  dateFilter,
  page,
  items,
  totalCount,
  selectedId,
  isPending,
  isError,
  isFetching,
  error,
  onStatusChange,
  onDateChange,
  onPageChange,
  onRefresh,
  onSelect,
}: {
  status: ReservationFilterStatus
  dateFilter: string
  page: number
  items: CashierReservation[]
  totalCount: number
  selectedId?: string
  isPending: boolean
  isError: boolean
  isFetching: boolean
  error: unknown
  onStatusChange: (status: ReservationFilterStatus) => void
  onDateChange: (date: string) => void
  onPageChange: (page: number) => void
  onRefresh: () => void
  onSelect: (reservationId: string) => void
}) {
  const today = getVietnamDateKey()

  return (
    <section
      aria-label="Danh sách đặt bàn"
      className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white"
    >
      <div className="space-y-2.5 border-b border-slate-100 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            className="flex flex-wrap gap-1"
            role="group"
            aria-label="Lọc theo trạng thái đặt bàn"
          >
            {statusTabs.map((tab) => (
              <button
                key={tab.status}
                type="button"
                aria-pressed={status === tab.status}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 aria-pressed:bg-emerald-50 aria-pressed:text-emerald-800"
                onClick={() => onStatusChange(tab.status)}
              >
                {tab.label}
                {status === tab.status && !isPending && (
                  <span className="ml-1.5 text-xs tabular-nums">
                    {totalCount}
                  </span>
                )}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label="Làm mới danh sách đặt bàn"
            title="Làm mới"
            className="grid size-9 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-50"
            disabled={isFetching}
            onClick={onRefresh}
          >
            <Icon name="refresh" size={16} />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label
            htmlFor="cashier-reservation-date"
            className="font-semibold text-slate-600"
          >
            Ngày hẹn:
          </label>
          <input
            id="cashier-reservation-date"
            type="date"
            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700"
            value={dateFilter}
            onChange={(event) => onDateChange(event.target.value)}
          />
          {dateFilter !== today && (
            <button
              type="button"
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium text-slate-600 hover:bg-slate-50"
              onClick={() => onDateChange(today)}
            >
              Hôm nay
            </button>
          )}
          {dateFilter && (
            <button
              type="button"
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium text-slate-600 hover:bg-slate-50"
              onClick={() => onDateChange('')}
            >
              Tất cả ngày
            </button>
          )}
        </div>
      </div>

      {isPending ? (
        <p role="status" className="p-5 text-sm text-slate-600">
          Đang tải danh sách đặt bàn…
        </p>
      ) : isError ? (
        <p role="alert" className="p-5 text-sm text-rose-700">
          {cashShiftError(error)}
        </p>
      ) : items.length === 0 ? (
        <p className="flex-1 bg-slate-50/70 px-4 py-12 text-center text-sm text-slate-600">
          Không có yêu cầu đặt bàn phù hợp bộ lọc hiện tại.
        </p>
      ) : (
        <ul className="min-h-0 max-h-[50dvh] flex-1 space-y-1 overflow-y-auto overscroll-contain bg-slate-50/70 p-2 lg:max-h-none">
          {items.map((item) => {
            const statusMeta = reservationStatuses[item.status] ?? {
              label: item.status,
              tone: 'slate' as const,
            }
            return (
              <li key={item.reservationId}>
                <button
                  type="button"
                  aria-pressed={item.reservationId === selectedId}
                  className="flex w-full items-start justify-between gap-3 rounded-xl border border-transparent bg-white/80 px-3.5 py-3 text-left hover:bg-slate-50 aria-pressed:border-emerald-200 aria-pressed:bg-emerald-50"
                  onClick={() => onSelect(item.reservationId)}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-semibold text-slate-900">
                        {item.contactName}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        {item.partySize} khách
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {formatReservationWindow(item.startAt, item.endAt)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.phone}
                      {item.assignedTableCodes.length > 0
                        ? ` · Bàn ${item.assignedTableCodes.join(', ')}`
                        : ''}
                    </p>
                  </div>
                  <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {totalCount > RESERVATIONS_PAGE_SIZE && (
        <Pagination
          total={totalCount}
          page={page}
          size={RESERVATIONS_PAGE_SIZE}
          onPage={onPageChange}
        />
      )}
    </section>
  )
}
