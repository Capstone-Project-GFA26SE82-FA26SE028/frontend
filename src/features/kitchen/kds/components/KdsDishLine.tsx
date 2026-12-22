import { Icon } from '../../../../components/Icon/Icon'
import { kdsToneStyles } from '../constants'
import { clock, formatMmSs, getTicketPriorityMeta, getTicketTimeUrgency, LATE_PRIORITY_BOOST } from '../utils/format'
import { KdsNoteBox } from './KdsNoteBox'
import type { Ticket, Dish, KdsColumnDefinition, KdsActions } from '../types'

type Props = KdsActions & {
  ticket: Ticket
  dish: Dish
  column: KdsColumnDefinition
  now: number
  late: (ticket: Ticket) => boolean
}

export function KdsDishLine({
  ticket,
  dish,
  column,
  now,
  late,
  onSelect,
  onRecipe,
  onTransition,
}: Props) {
  const tone = kdsToneStyles[column.tone]
  const isLate = late(ticket)
  const urgency = getTicketTimeUrgency(ticket, now, isLate)
  const priorityMeta = getTicketPriorityMeta(ticket.priority)

  const isCooking = ticket.status === 'Cooking'
  const isReady = ticket.status === 'Ready'
  const isHold = ticket.status === 'Hold'
  const canTransition = !isHold && !isReady

  const urgencyBadgeStyle =
    urgency.status === 'late'
      ? 'border border-rose-300 bg-rose-100 text-rose-800 font-extrabold'
      : urgency.status === 'warning'
        ? 'border border-amber-300 bg-amber-100 text-amber-900 font-bold'
        : 'border border-slate-200/80 bg-white/80 text-slate-600 font-semibold'

  const quantityBgStyle =
    urgency.status === 'late'
      ? 'border-2 border-rose-500 bg-rose-50 text-rose-800'
      : urgency.status === 'warning'
        ? 'border-2 border-amber-400 bg-amber-50 text-amber-900'
        : 'bg-slate-900 text-white'

  return (
    <div data-ticket-id={ticket.id} className="flex flex-1 flex-col justify-between gap-3 pt-3">
      <div className="space-y-2.5">
        {/* Số lượng + Tên món */}
        <div className="flex items-start gap-3">
          <div
            className={`flex size-12 shrink-0 items-center justify-center rounded-xl text-xl font-black transition-colors ${quantityBgStyle}`}
          >
            ×{ticket.quantity}
          </div>

          <div className="min-w-0 flex-1">
            <h4 className="text-base font-extrabold leading-snug text-slate-900">
              {dish.name}
            </h4>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs tabular-nums ${urgencyBadgeStyle}`}
              >
                {urgency.status !== 'normal' ? (
                  <span
                    className={`size-2 rounded-full animate-ping ${
                      urgency.status === 'late' ? 'bg-rose-600' : 'bg-amber-500'
                    }`}
                  />
                ) : (
                  <Icon name="clock" size={12} />
                )}
                <span>{urgency.label}</span>
              </span>
              <span
                title={`Độ ưu tiên gốc: ${priorityMeta.value}${urgency.status === 'late' && priorityMeta.level !== 'remake' ? ` (+${LATE_PRIORITY_BOOST} do trễ → ${priorityMeta.value + LATE_PRIORITY_BOOST})` : ''} (số càng lớn càng làm trước)`}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs tabular-nums ${priorityMeta.className}`}
              >
                {priorityMeta.level === 'urgent' || priorityMeta.level === 'remake' ? (
                  <Icon name="fire" size={11} />
                ) : null}
                <span>{priorityMeta.label}</span>
              </span>
              {urgency.status === 'late' && priorityMeta.level !== 'remake' && (
                <span
                  title={`Tự động cộng ${LATE_PRIORITY_BOOST} độ ưu tiên vì món đã trễ`}
                  className="inline-flex items-center rounded-md border border-rose-300 bg-rose-100 px-2 py-0.5 text-xs font-extrabold tabular-nums text-rose-800"
                >
                  +{LATE_PRIORITY_BOOST} trễ
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Tiến độ nấu & Đếm ngược */}
        {isCooking && (() => {
          const started = ticket.started || ticket.created
          const elapsedMs = Math.max(0, now - started)
          const targetMs = ticket.estimatedMinutes && ticket.estimatedMinutes > 0
            ? ticket.estimatedMinutes * 60000
            : null
          const remainingMs = targetMs !== null ? targetMs - elapsedMs : null
          return (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span
                  className={`font-extrabold ${
                    urgency.status === 'late'
                      ? 'text-rose-700'
                      : urgency.status === 'warning'
                        ? 'text-amber-800'
                        : 'text-sky-800'
                  }`}
                >
                  {remainingMs !== null
                    ? remainingMs > 0
                      ? `Còn ${formatMmSs(remainingMs)}`
                      : `Quá giờ +${formatMmSs(-remainingMs)}`
                    : `Đã nấu ${formatMmSs(elapsedMs)}`}
                </span>
                {targetMs !== null && (
                  <span className="font-semibold text-slate-500">
                    {formatMmSs(elapsedMs)} / {formatMmSs(targetMs)}
                  </span>
                )}
              </div>
              {urgency.progressPercent !== undefined && (
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/80">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      urgency.status === 'late'
                        ? 'bg-rose-500'
                        : urgency.status === 'warning'
                          ? 'bg-amber-500'
                          : 'bg-sky-500'
                    }`}
                    style={{ width: `${urgency.progressPercent}%` }}
                  />
                </div>
              )}
            </div>
          )
        })()}

        {/* Ghi chú & Option từ khách */}
        <KdsNoteBox note={ticket.note} />

        {ticket.previousNote !== undefined && (
          <button
            type="button"
            className="flex min-h-8 items-center gap-1.5 text-xs font-bold text-sky-700"
            onClick={() => onSelect(ticket.id)}
          >
            <span className="size-1.5 rounded-full bg-sky-500" />
            Ghi chú vừa cập nhật · Bấm để xem
            <Icon name="chevron" size={12} />
          </button>
        )}
      </div>

      {/* Thanh nút thao tác đáy thẻ */}
      <div className="flex items-center gap-2 pt-1">
        {isHold ? (
          <div className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-violet-200 bg-white/85 px-3 py-2 text-sm font-bold text-violet-800">
            <Icon name="clock" size={16} />
            <span>Chờ lên món</span>
          </div>
        ) : isReady ? (
          <div className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white/85 px-3 py-2 text-sm font-bold text-emerald-800">
            <Icon name="check" size={16} />
            <span>Xong lúc {clock(ticket.finished || now)}</span>
          </div>
        ) : (
          <button
            type="button"
            disabled={!canTransition}
            onClick={() => onTransition(ticket)}
            className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-extrabold text-white shadow-xs transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-emerald-600 ${tone.actionBtn}`}
          >
            <Icon name={isCooking ? 'check' : 'fire'} size={17} />
            <span>{isCooking ? 'Báo đã xong' : 'Bắt đầu nấu'}</span>
          </button>
        )}

        <button
          type="button"
          title={`Xem công thức ${dish.name}`}
          aria-label={`Xem công thức ${dish.name}`}
          onClick={() => onRecipe(dish.id)}
          className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-white/90 text-slate-700 transition-colors hover:bg-white active:scale-95"
        >
          <Icon name="receipt" size={18} />
        </button>

        <button
          type="button"
          title={`Chi tiết & làm lại ${dish.name}`}
          aria-label={`Chi tiết ${dish.name}`}
          onClick={() => onSelect(ticket.id)}
          className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-white/90 text-slate-700 transition-colors hover:bg-white active:scale-95"
        >
          <Icon name="settings" size={18} />
        </button>
      </div>
    </div>
  )
}
