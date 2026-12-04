import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../../../components/Badge/Badge'
import { HomeHeader } from '../../../../components/HomeHeader/HomeHeader'
import { Icon } from '../../../../components/Icon/Icon'
import { Modal } from '../../../../components/Modal/Modal'
import { reservationError, type CreatedReservation } from '../api/reservationApi'
import { useMyReservations } from '../hooks/useMyReservations'
import {
  canCustomerCancelReservation,
  formatReservationWindow,
  formatVietnamTime,
  reservationStatuses,
} from '../utils/reservationDisplay'

export function MyReservationsPage() {
  const {
    reservations,
    cancellation,
    page,
    setPage,
    status,
    changeStatus,
    hasNextPage,
  } = useMyReservations()
  const [selected, setSelected] = useState<CreatedReservation | null>(null)
  const [cancelNotice, setCancelNotice] = useState('')

  return (
    <div lang="vi" className="min-h-dvh bg-[#faf9f6] text-[#173e32]">
      <HomeHeader />
      <main className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6 sm:px-6 sm:py-8 lg:max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              to="/restaurants"
              className="inline-flex items-center gap-2 text-sm font-semibold text-brand"
            >
              <Icon name="chevron" size={16} className="rotate-180" />
              Xem nhà hàng
            </Link>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Đặt bàn của tôi
            </h1>
          </div>
          <Link to="/reservation" className="btn-primary">
            <Icon name="calendar" size={16} />
            Đặt bàn mới
          </Link>
        </div>

        <div
          aria-label="Lọc theo trạng thái đặt bàn"
          role="group"
          className="flex gap-1 overflow-x-auto rounded-xl border border-stone-200 bg-white px-2"
        >
          {[
            ['', 'Tất cả'],
            ...Object.entries(reservationStatuses).map(([value, item]) => [
              value,
              item.label,
            ]),
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={status === value}
              onClick={() => changeStatus(value)}
              className="min-h-11 shrink-0 border-b-2 border-transparent px-3 py-2 text-center text-sm font-medium text-muted hover:text-brand aria-pressed:border-brand aria-pressed:text-brand lg:min-w-0 lg:grow lg:shrink lg:px-2"
            >
              {label}
            </button>
          ))}
        </div>

        {cancelNotice && (
          <p role="status" className="text-sm font-medium text-brand">
            {cancelNotice}
          </p>
        )}

        {reservations.isPending ? (
          <p role="status">Đang tải danh sách đặt bàn…</p>
        ) : reservations.isError ? (
          <div className="panel space-y-3 p-5">
            <p role="alert" className="text-sm text-rose-800">
              {reservationError(reservations.error)}
            </p>
            <button
              type="button"
              className="btn-secondary"
              disabled={reservations.isFetching}
              onClick={() => void reservations.refetch()}
            >
              Thử lại
            </button>
          </div>
        ) : reservations.data.items.length === 0 ? (
          <div className="panel space-y-3 p-6 text-center">
            <p className="text-sm text-muted">
              {page === 1
                ? status
                  ? 'Không có yêu cầu đặt bàn ở trạng thái này.'
                  : 'Bạn chưa có yêu cầu đặt bàn nào.'
                : 'Không còn dữ liệu đặt bàn.'}
            </p>
            {!status && (
              <Link to="/reservation" className="btn-secondary inline-flex">
                Đặt bàn ngay
              </Link>
            )}
          </div>
        ) : (
          <ul className="space-y-3">
            {reservations.data.items.map((item) => {
              const badge = reservationStatuses[item.status]
              const canCancel = canCustomerCancelReservation(item)
              const tableCodes = item.assignedTableCodes ?? []
              return (
                <li key={item.reservationId}>
                  <article className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
                      <div className="min-w-0">
                        <h2 className="truncate text-base font-bold text-[#173e32]">
                          {item.restaurantName || 'Nhà hàng'}
                        </h2>
                        <p className="mt-0.5 break-all font-mono text-xs text-muted">
                          Mã: {item.reservationId}
                        </p>
                      </div>
                      <Badge tone={badge?.tone ?? 'slate'}>
                        {badge?.label ?? item.status}
                      </Badge>
                    </div>

                    <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                      <div className="flex items-center gap-2">
                        <Icon name="clock" size={16} className="text-brand" />
                        <dt className="sr-only">Thời gian</dt>
                        <dd className="font-semibold">
                          {formatReservationWindow(item.startAt, item.endAt)}
                        </dd>
                      </div>
                      <div className="flex items-center gap-2">
                        <Icon name="users" size={16} className="text-brand" />
                        <dt className="sr-only">Số khách</dt>
                        <dd className="font-medium">{item.partySize} khách</dd>
                      </div>
                      <div className="flex items-center gap-2 text-muted">
                        <Icon name="phone" size={15} className="text-brand" />
                        <dt className="sr-only">Người liên hệ</dt>
                        <dd>
                          {item.contactName} · {item.phone}
                        </dd>
                      </div>
                      {item.holdUntil && item.status === 'Confirmed' && (
                        <div className="flex items-center gap-2 text-amber-800">
                          <Icon name="calendar" size={15} />
                          <dt className="sr-only">Giữ bàn đến</dt>
                          <dd>Giữ bàn đến {formatVietnamTime(item.holdUntil)}</dd>
                        </div>
                      )}
                    </dl>

                    {(item.assignedAreaName || tableCodes.length > 0) && (
                      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-emerald-50/70 px-3 py-2 text-xs font-medium text-emerald-900">
                        <Icon name="table" size={15} className="text-brand" />
                        {item.assignedAreaName && (
                          <span>Khu vực: {item.assignedAreaName}</span>
                        )}
                        {tableCodes.length > 0 && (
                          <span>
                            {item.assignedAreaName ? '· ' : ''}Bàn:{' '}
                            {tableCodes.join(', ')}
                          </span>
                        )}
                      </div>
                    )}

                    {canCancel && (
                      <div className="mt-3 flex justify-end border-t border-stone-100 pt-3">
                        <button
                          type="button"
                          onClick={() => {
                            cancellation.reset()
                            setCancelNotice('')
                            setSelected(item)
                          }}
                          className="inline-flex min-h-10 items-center rounded-lg border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          Hủy đặt bàn
                        </button>
                      </div>
                    )}
                  </article>
                </li>
              )
            })}
          </ul>
        )}

        {(page > 1 || hasNextPage) && (
          <nav
            aria-label="Phân trang đặt bàn"
            className="flex items-center justify-between gap-3"
          >
            <button
              type="button"
              className="btn-secondary"
              disabled={page === 1 || reservations.isFetching}
              onClick={() => setPage(page - 1)}
            >
              Trang trước
            </button>
            <span className="text-sm text-muted">Trang {page}</span>
            <button
              type="button"
              className="btn-secondary"
              disabled={!hasNextPage || reservations.isFetching}
              onClick={() => setPage(page + 1)}
            >
              Trang sau
            </button>
          </nav>
        )}
      </main>

      {selected && (
        <Modal
          title="Hủy đặt bàn?"
          onClose={() => {
            if (!cancellation.isPending) setSelected(null)
          }}
        >
          <div className="space-y-4 p-5">
            <p className="text-sm text-muted">
              Bạn có chắc muốn hủy yêu cầu đặt bàn tại{' '}
              <strong className="text-ink">
                {selected.restaurantName || 'nhà hàng'}
              </strong>{' '}
              lúc{' '}
              <strong className="text-ink">
                {formatReservationWindow(selected.startAt, selected.endAt)}
              </strong>
              ?
            </p>
            {cancellation.isError && (
              <p role="alert" className="text-sm text-rose-700">
                {reservationError(cancellation.error)}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                className="btn-secondary"
                disabled={cancellation.isPending}
                onClick={() => setSelected(null)}
              >
                Giữ đặt bàn
              </button>
              <button
                type="button"
                disabled={cancellation.isPending}
                onClick={() =>
                  cancellation.mutate(selected.reservationId, {
                    onSuccess: () => {
                      setCancelNotice('Đã hủy yêu cầu đặt bàn.')
                      setSelected(null)
                    },
                  })
                }
                className="rounded-xl bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
              >
                {cancellation.isPending ? 'Đang hủy…' : 'Xác nhận hủy'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
