import { useRef, useState } from 'react'
import { Badge } from '../../../../components/Badge/Badge'
import { Modal } from '../../../../components/Modal/Modal'
import type { useCashierReservations } from '../hooks/useCashierReservations'
import type {
  CashierReservation,
} from '../types/types'
import {
  formatReservationWindow,
  formatVietnamTime,
  reservationStatuses,
} from '../../../customer/reservation/utils/reservationDisplay'
import {
  canStaffCheckIn,
  canStaffConfirmOrReject,
  canStaffModifyConfirmed,
} from '../utils/reservationHelpers'
import { ReservationReviewDialog } from './ReservationReviewDialog'

type MutationBundle = Pick<
  ReturnType<typeof useCashierReservations>,
  'confirm' | 'reject' | 'update' | 'checkIn' | 'cancel'
>

export function ReservationDetails({
  selected,
  nowMs,
  listHasError,
  confirm,
  reject,
  update,
  checkIn,
  cancel,
}: {
  selected?: CashierReservation
  nowMs: number
  listHasError: boolean
} & MutationBundle) {
  const [pickerMode, setPickerMode] = useState<'edit' | null>(null)
  const [confirmAction, setConfirmAction] = useState<
    'confirm' | 'reject' | 'cancel' | null
  >(null)
  const sending = useRef(false)

  if (!selected) {
    return (
      <section
        aria-label="Chi tiết đặt bàn"
        className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white"
      >
        <div className="p-5">
          <h2 className="font-semibold text-slate-900">Chi tiết đặt bàn</h2>
          <p className="mt-1 text-sm text-slate-600">
            Chọn một yêu cầu đặt bàn ở danh sách bên trái để xem và xử lý.
          </p>
        </div>
      </section>
    )
  }

  const statusMeta = reservationStatuses[selected.status] ?? {
    label: selected.status,
    tone: 'slate' as const,
  }
  const allowConfirmOrReject =
    !listHasError && canStaffConfirmOrReject(selected, nowMs)
  const allowModifyConfirmed =
    !listHasError && canStaffModifyConfirmed(selected, nowMs)
  const allowCheckIn = !listHasError && canStaffCheckIn(selected, nowMs)
  const busy =
    confirm.isPending ||
    reject.isPending ||
    update.isPending ||
    checkIn.isPending ||
    cancel.isPending

  return (
    <section
      aria-label="Chi tiết đặt bàn"
      className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 px-5 py-4">
        <div className="min-w-0 break-words">
          <h2 className="text-lg font-bold text-slate-900">
            {selected.contactName}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {selected.phone} · {selected.partySize} khách
          </p>
        </div>
        <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
      </div>

      <dl className="grid gap-3 px-5 py-4 text-sm lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
        <div className="rounded-xl bg-slate-50 px-4 py-3">
          <dt className="text-xs font-semibold text-slate-500">
            Khung giờ đặt bàn
          </dt>
          <dd className="mt-1 font-semibold text-slate-900">
            {formatReservationWindow(selected.startAt, selected.endAt)}
          </dd>
          {selected.holdUntil && (
            <p className="mt-1 text-xs text-slate-600">
              Hạn khách đến: {formatVietnamTime(selected.holdUntil)}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-slate-100 px-4 py-3">
          <dt className="text-xs font-semibold text-slate-500">
            Liên hệ và tiếp nhận
          </dt>
          <dd className="mt-1 font-medium text-slate-900">
            <a href={`tel:${selected.phone.replace(/[^+0-9]/g, '')}`}
              className="font-semibold text-emerald-700 underline underline-offset-4">
              Gọi khách: {selected.phone}
            </a>
            <p className="mt-2 text-xs font-normal leading-5 text-slate-600">
              Kiểm tra khả năng tiếp nhận và trao đổi với khách trước khi duyệt.
              Việc sắp xếp bàn do nhà hàng xử lý riêng khi đón khách.
            </p>
          </dd>
        </div>

        {selected.confirmedAt && (
          <div className="flex justify-between gap-3 border-t border-slate-100 pt-3">
            <dt className="text-slate-500">Thời điểm xác nhận</dt>
            <dd className="font-medium text-slate-800">
              {new Date(selected.confirmedAt).toLocaleString('vi-VN')}
            </dd>
          </div>
        )}

        {selected.cancelledAt && (
          <div className="flex justify-between gap-3 border-t border-slate-100 pt-3">
            <dt className="text-slate-500">Thời điểm hủy</dt>
            <dd className="font-medium text-slate-800">
              {new Date(selected.cancelledAt).toLocaleString('vi-VN')}
            </dd>
          </div>
        )}

        {selected.status === 'Pending' && !allowConfirmOrReject && (
          <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-900">
            Đã quá hạn duyệt (phải xác nhận hoặc từ chối trước giờ hẹn ít nhất
            30 phút).
          </p>
        )}

        {selected.status === 'Confirmed' && !allowCheckIn && (
          <p className="rounded-xl bg-sky-50 px-4 py-3 text-xs text-sky-900">
            Có thể ghi nhận khách đến từ 30 phút trước giờ hẹn đến hạn khách đến.
          </p>
        )}
      </dl>

      <div className="mt-auto shrink-0 space-y-2 border-t border-slate-100 bg-slate-50/70 px-5 py-4">
        {selected.status === 'Pending' && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!allowConfirmOrReject || busy}
              className="rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-45"
              onClick={() => setConfirmAction('reject')}
            >
              Từ chối
            </button>
            <button
              type="button"
              disabled={!allowConfirmOrReject || busy}
              className="btn-primary flex-1"
              onClick={() => setConfirmAction('confirm')}
            >
              Xác nhận đặt bàn
            </button>
          </div>
        )}

        {selected.status === 'Confirmed' && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!allowModifyConfirmed || busy}
              className="rounded-xl border border-rose-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-45"
              onClick={() => setConfirmAction('cancel')}
            >
              Hủy đặt bàn
            </button>
            <button
              type="button"
              disabled={!allowModifyConfirmed || busy}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-45"
              onClick={() => setPickerMode('edit')}
            >
              Đổi giờ đến
            </button>
            <button
              type="button"
              disabled={!allowCheckIn || busy}
              className="btn-primary flex-1"
              onClick={() => checkIn.mutate(selected.reservationId)}
            >
              {checkIn.isPending ? 'Đang ghi nhận…' : 'Khách đã đến'}
            </button>
          </div>
        )}

        {selected.status === 'CheckedIn' && (
          <p className="text-center text-xs text-slate-600">
            Khách đã đến. Sắp xếp và mở bàn riêng để bắt đầu phục vụ.
          </p>
        )}
        {selected.status !== 'Pending' && selected.status !== 'Confirmed' && selected.status !== 'CheckedIn' && (
          <p className="text-center text-xs text-slate-500">
            Yêu cầu đặt bàn đã ở trạng thái kết thúc ({statusMeta.label}).
          </p>
        )}
      </div>

      {pickerMode && (
        <ReservationReviewDialog
          key={`${selected.reservationId}-${pickerMode}`}
          mode={pickerMode}
          reservation={selected}
          submitting={confirm.isPending || update.isPending}
          onClose={() => setPickerMode(null)}
          onUpdate={({ startAt }) =>
            update.mutateAsync({
              reservationId: selected.reservationId,
              startAt,
            })
          }
        />
      )}

      {confirmAction && (
        <Modal
          title={
            confirmAction === 'confirm'
              ? 'Xác nhận yêu cầu đặt bàn'
              : confirmAction === 'reject'
              ? 'Từ chối yêu cầu đặt bàn'
              : 'Hủy lịch đặt bàn đã xác nhận'
          }
          onClose={() => { if (!busy) setConfirmAction(null) }}
        >
          <div className="space-y-4 p-6">
            <p className="text-sm text-slate-700">
              {confirmAction === 'confirm'
                ? `Bạn đã kiểm tra khả năng tiếp nhận và trao đổi với ${selected.contactName}? Xác nhận lịch hẹn cho ${selected.partySize} khách lúc ${formatReservationWindow(selected.startAt, selected.endAt)}. Việc xếp bàn được xử lý riêng.`
                : confirmAction === 'reject'
                ? `Xác nhận từ chối yêu cầu đặt bàn của ${selected.contactName} (${selected.partySize} khách)?`
                : `Xác nhận hủy đặt bàn của ${selected.contactName} lúc ${formatReservationWindow(selected.startAt, selected.endAt)}?`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                disabled={busy}
                onClick={() => setConfirmAction(null)}
              >
                Quay lại
              </button>
              <button
                type="button"
                className={confirmAction === 'confirm' ? 'btn-primary' : 'rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50'}
                disabled={busy || (confirmAction === 'cancel' ? !allowModifyConfirmed : !allowConfirmOrReject)}
                onClick={() => {
                  if (sending.current || busy || (confirmAction === 'cancel' ? !allowModifyConfirmed : !allowConfirmOrReject)) return
                  sending.current = true
                  const mutation =
                    confirmAction === 'confirm'
                      ? confirm.mutateAsync({ reservationId: selected.reservationId })
                      : confirmAction === 'reject'
                      ? reject.mutateAsync(selected.reservationId)
                      : cancel.mutateAsync(selected.reservationId)
                  void mutation.then(() => setConfirmAction(null)).catch(() => {}).finally(() => { sending.current = false })
                }}
              >
                {busy
                  ? 'Đang xử lý…'
                  : confirmAction === 'confirm'
                    ? 'Xác nhận đặt bàn'
                    : confirmAction === 'reject'
                    ? 'Xác nhận từ chối'
                    : 'Xác nhận hủy'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  )
}
