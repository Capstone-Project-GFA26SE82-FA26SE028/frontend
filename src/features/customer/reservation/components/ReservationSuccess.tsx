import { Link } from 'react-router-dom'
import { Badge } from '../../../../components/Badge/Badge'
import { Icon } from '../../../../components/Icon/Icon'
import type { CreatedReservation } from '../api/reservationApi'
import { formatReservationWindow, reservationStatuses } from '../utils/reservationDisplay'

type ReservationSuccessProps = {
  onReset: () => void
  reservation: CreatedReservation
}

export function ReservationSuccess({ onReset, reservation }: ReservationSuccessProps) {
  const status = reservationStatuses[reservation.status]
  return (
    <div className="py-4">
      <div className="text-center">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-mint text-brand">
          <Icon name="check" size={30} />
        </span>
        <h2 className="mt-4 text-2xl font-bold">Đã gửi yêu cầu đặt bàn</h2>
        <p role="status" className="mt-2 text-sm leading-6 text-muted">
          Nhà hàng đã tiếp nhận yêu cầu và sẽ liên hệ xác nhận. Bàn chỉ được giữ sau khi nhà hàng duyệt yêu cầu.
        </p>
      </div>

      <dl className="mt-6 space-y-3 rounded-2xl border border-stone-200 bg-stone-50/70 p-4 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200/70 pb-3">
          <dt className="text-muted">Trạng thái</dt>
          <dd>
            <Badge tone={status?.tone ?? 'amber'}>
              {status?.label ?? reservation.status}
            </Badge>
          </dd>
        </div>
        {reservation.restaurantName && (
          <div className="flex flex-wrap justify-between gap-2">
            <dt className="text-muted">Nhà hàng</dt>
            <dd className="text-right font-semibold text-ink">
              {reservation.restaurantName}
            </dd>
          </div>
        )}
        <div className="flex flex-wrap justify-between gap-2">
          <dt className="text-muted">Thời gian</dt>
          <dd className="text-right font-semibold text-ink">
            {formatReservationWindow(reservation.startAt, reservation.endAt)}
          </dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2">
          <dt className="text-muted">Số khách</dt>
          <dd className="font-semibold text-ink">{reservation.partySize} người</dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2">
          <dt className="text-muted">Người liên hệ</dt>
          <dd className="text-right font-medium text-ink">{reservation.contactName}</dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2">
          <dt className="text-muted">Số điện thoại</dt>
          <dd className="font-medium text-ink">{reservation.phone}</dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2 border-t border-stone-200/70 pt-3 text-xs">
          <dt className="text-muted">Mã yêu cầu</dt>
          <dd className="break-all font-mono text-ink">{reservation.reservationId}</dd>
        </div>
      </dl>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Link to="/my-reservations" className="btn-primary flex-1 text-center">
          Xem đặt bàn của tôi
        </Link>
        <button type="button" onClick={onReset} className="btn-secondary flex-1">
          Tạo yêu cầu khác
        </button>
      </div>
    </div>
  )
}
