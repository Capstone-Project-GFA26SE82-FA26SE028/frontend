import { useState } from 'react'
import { Icon } from '../../../../components/Icon/Icon'
import { Modal } from '../../../../components/Modal/Modal'
import { kdsPriorityPresets, kdsRemakePresets } from '../constants'
import { clock, formatOrderCode } from '../utils/format'
import { KdsNoteBox } from './KdsNoteBox'
import type { Ticket, Dish } from '../types'

export function KdsDishDetailModal({
  ticket,
  dish,
  pending = false,
  canRemake = true,
  onClose,
  onRecipe,
  onPriority,
  onRemake,
}: {
  ticket: Ticket
  dish: Dish
  pending?: boolean
  canRemake?: boolean
  onClose: () => void
  onRecipe: (id: string) => void
  onPriority?: (priority: number) => Promise<boolean>
  onRemake?: (reason: string) => Promise<boolean>
}) {
  const [remakeReason, setRemakeReason] = useState('')
  const [customOpen, setCustomOpen] = useState(false)

  return (
    <Modal title="Chi tiết món" onClose={onClose}>
      <div className="space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-600">{formatOrderCode(ticket.order, ticket.tableCode)}</p>
            <h3 className="break-words text-xl font-extrabold text-slate-900">×{ticket.quantity} · {dish.name}</h3>
          </div>
          <button
            type="button"
            className="flex min-h-11 items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-sm font-bold text-emerald-900 hover:bg-emerald-100"
            aria-label={`Xem công thức ${dish.name}`}
            onClick={() => {
              onClose()
              onRecipe(dish.id)
            }}
          >
            <Icon name="receipt" size={16} />
            Công thức
          </button>
        </div>

        <KdsNoteBox note={ticket.note} fallback="Không có ghi chú" />

        {ticket.previousNote !== undefined && (
          <p className="whitespace-pre-line text-sm text-slate-500">
            Trước cập nhật: {ticket.previousNote}
          </p>
        )}

        <div className="flex items-center justify-between text-sm text-slate-700">
          <span>{dish.area}</span>
          <strong>
            {
              {
                Pending: 'Chờ chế biến',
                Cooking: 'Đang chế biến',
                Ready: 'Sẵn sàng',
                Hold: 'Tạm hoãn',
                Served: 'Đã phục vụ',
                Cancelled: 'Đã hủy',
              }[ticket.status]
            }
          </strong>
        </div>

        <dl aria-label="Các mốc thời gian" className="divide-y divide-slate-200 rounded-xl bg-slate-50 px-3 text-sm">
          <div className="flex justify-between gap-3 py-2">
            <dt className="text-slate-600">Nhận món</dt>
            <dd className="font-semibold tabular-nums text-slate-900">{clock(ticket.created)}</dd>
          </div>
          {ticket.started !== undefined && (
            <div className="flex justify-between gap-3 py-2">
              <dt className="text-slate-600">Bắt đầu nấu</dt>
              <dd className="font-semibold tabular-nums text-slate-900">{clock(ticket.started)}</dd>
            </div>
          )}
          {ticket.finished !== undefined && (
            <div className="flex justify-between gap-3 py-2">
              <dt className="text-slate-600">Hoàn thành</dt>
              <dd className="font-semibold tabular-nums text-slate-900">{clock(ticket.finished)}</dd>
            </div>
          )}
        </dl>

        {onPriority && (
          <div className="border-t border-slate-100 pt-4">
            <p className="mb-2 text-sm font-bold text-slate-800">Mức ưu tiên:</p>
            <div className="grid grid-cols-3 gap-2">
              {kdsPriorityPresets.map((p) => (
                <button
                  key={p.val}
                  type="button"
                  disabled={pending}
                  onClick={async () => {
                    const ok = await onPriority(p.val)
                    if (ok) onClose()
                  }}
                  className={`min-h-11 rounded-xl border px-3 py-2 text-sm font-bold transition-all active:scale-95 ${
                    (ticket.priority || 0) === p.val
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {onRemake && canRemake && !['Hold', 'Served', 'Cancelled'].includes(ticket.status) && (
          <div className="border-t border-slate-100 pt-4">
            <p className="mb-2 text-sm font-bold text-rose-800">Báo làm lại món:</p>
            <div className="grid grid-cols-2 gap-2">
              {kdsRemakePresets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={pending}
                  onClick={async () => {
                    const ok = await onRemake(preset)
                    if (ok) onClose()
                  }}
                  className="min-h-11 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800 transition-all hover:bg-rose-100 active:scale-95"
                >
                  {preset}
                </button>
              ))}
            </div>

            {!customOpen ? (
              <button
                type="button"
                onClick={() => setCustomOpen(true)}
                className="mt-2 min-h-10 text-xs font-bold text-slate-600 underline"
              >
                Nhập lý do khác…
              </button>
            ) : (
              <form
                className="mt-2.5 flex gap-2"
                onSubmit={async (e) => {
                  e.preventDefault()
                  if (!remakeReason.trim()) return
                  const ok = await onRemake(remakeReason.trim())
                  if (ok) onClose()
                }}
              >
                <input
                  required
                  placeholder="Nhập lý do làm lại…"
                  className="min-h-11 flex-1 rounded-xl border border-rose-200 px-3 text-sm outline-none focus:border-rose-400"
                  value={remakeReason}
                  onChange={(e) => setRemakeReason(e.target.value)}
                />
                <button
                  type="submit"
                  disabled={pending || !remakeReason.trim()}
                  className="min-h-11 rounded-xl bg-rose-600 px-4 text-sm font-bold text-white disabled:opacity-50"
                >
                  Gửi
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </Modal>
  )
}
