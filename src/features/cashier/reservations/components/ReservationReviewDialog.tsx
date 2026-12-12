import { useRef, useState } from 'react'
import { Modal } from '../../../../components/Modal/Modal'
import { cashShiftError } from '../../shifts/api/cashShiftApi'
import type { CashierReservation } from '../types/types'
import { buildVietnamIsoTimestamp, getReservationDateAndTime } from '../utils/reservationHelpers'

export function ReservationReviewDialog({
  reservation, submitting, onClose, onUpdate,
}: {
  mode: 'edit'
  reservation: CashierReservation
  submitting: boolean
  onClose: () => void
  onUpdate: (payload: { startAt: string }) => Promise<unknown>
}) {
  const initial = getReservationDateAndTime(reservation.startAt)
  const [date, setDate] = useState(initial.date)
  const [time, setTime] = useState(initial.time)
  const [error, setError] = useState('')
  const sending = useRef(false)

  return (
    <Modal title="Đổi giờ đến" onClose={() => { if (!sending.current && !submitting) onClose() }}>
      <form className="space-y-4 p-6" onSubmit={(event) => {
        event.preventDefault()
        if (sending.current || submitting) return
        sending.current = true
        setError('')
        void onUpdate({ startAt: buildVietnamIsoTimestamp(date, time) })
          .then(onClose)
          .catch((reason: unknown) => setError(cashShiftError(reason)))
          .finally(() => { sending.current = false })
      }}>
        <p className="text-sm text-slate-600">Thống nhất giờ đến mới với {reservation.contactName}. Việc xếp bàn được nhà hàng xử lý riêng.</p>
        <label className="block text-sm font-medium text-slate-700">
          Ngày đến
          <input type="date" required value={date} disabled={submitting}
            onChange={(event) => setDate(event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Giờ đến (giờ Việt Nam)
          <input type="time" required value={time} disabled={submitting}
            onChange={(event) => setTime(event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" />
        </label>
        {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" disabled={submitting} onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold">Quay lại</button>
          <button type="submit" disabled={submitting || !date || !time} className="btn-primary">
            {submitting ? 'Đang lưu…' : 'Lưu giờ đến'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
