import { Icon } from '../../../../components/Icon/Icon'
import { getTicketTimeUrgency } from '../utils/format'
import { KdsNoteBox } from './KdsNoteBox'
import type { Ticket, Dish, KdsActions } from '../types'

type Props = KdsActions & {
  ticket: Ticket
  dish: Dish
  now: number
}

export function KdsDishLine({ ticket, dish, now, onSelect, onRecipe, onTransition }: Props) {
  const urgency = getTicketTimeUrgency(ticket, now, !!ticket.dueAt && now >= ticket.dueAt)
  const cooking = ticket.status === 'Cooking'
  const canTransition = cooking || ticket.status === 'Pending'
  const action = cooking ? 'Báo đã xong' : 'Bắt đầu nấu'
  const hasDishImage = dish.image && dish.image !== '/images/menu-placeholder.svg'
  const timingStyle = {
    normal: 'bg-slate-100 text-slate-700',
    warning: 'bg-amber-100 text-amber-900',
    late: 'bg-rose-100 text-rose-900',
  }[urgency.status]
  const progressStyle = {
    normal: 'bg-sky-600',
    warning: 'bg-amber-500',
    late: 'bg-rose-600',
  }[urgency.status]

  return (
    <div
      data-ticket-id={ticket.id}
      className="relative isolate space-y-2 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-3"
    >
      {hasDishImage && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <img
            key={dish.image}
            src={dish.image}
            alt=""
            draggable={false}
            loading="lazy"
            onError={(event) => { event.currentTarget.hidden = true }}
            className="absolute inset-0 size-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-linear-to-r from-white via-white/90 to-white/40" />
        </div>
      )}
      <div className="flex items-start gap-2.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-slate-900 text-lg font-black tabular-nums text-white">
          ×{ticket.quantity}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-base font-extrabold leading-snug text-slate-950">{dish.name}</h3>
          <div className="mt-1 flex flex-wrap gap-1">
            <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-bold tabular-nums ${timingStyle}`}>
              <Icon name={ticket.status === 'Ready' ? 'check' : 'clock'} size={13} />
              {urgency.label}
            </span>
            {!!ticket.priority && (
              <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-xs font-bold text-amber-950">
                Ưu tiên {ticket.priority}
              </span>
            )}
          </div>
        </div>
        <button
          type="button"
          aria-label={`Xem công thức ${dish.name}`}
          title="Công thức"
          onClick={() => onRecipe(dish.id)}
          className="grid size-11 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-emerald-700"
        >
          <Icon name="receipt" size={17} />
        </button>
      </div>

      {cooking && !!ticket.estimatedMinutes && urgency.progressPercent !== undefined && (
        <div
          role="progressbar"
          aria-label={`Tiến độ nấu ${dish.name}`}
          aria-valuenow={urgency.progressPercent}
          className="h-1.5 overflow-hidden rounded-full bg-slate-100"
        >
          <div className={`h-full rounded-full ${progressStyle}`} style={{ width: `${urgency.progressPercent}%` }} />
        </div>
      )}

      <KdsNoteBox note={ticket.note} />

      <div className="flex items-center gap-2">
        {canTransition ? (
          <button
            type="button"
            aria-label={`${action} ${dish.name}`}
            onClick={() => onTransition(ticket)}
            className={`flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl px-2 text-sm font-extrabold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-60 ${cooking ? 'bg-sky-700 hover:bg-sky-800' : 'bg-emerald-700 hover:bg-emerald-800'}`}
          >
            <Icon name={cooking ? 'check' : 'fire'} size={16} />
            {action}
          </button>
        ) : (
          <span className="flex-1 text-sm font-bold text-slate-900">
            {ticket.status === 'Ready' ? 'Chờ phục vụ' : 'Chờ lệnh lên món'}
          </span>
        )}

        <button
          type="button"
          aria-label={`Chi tiết ${dish.name}`}
          title="Chi tiết món"
          onClick={() => onSelect(ticket.id)}
          className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2 text-xs font-bold text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-emerald-700"
        >
          <Icon name="settings" size={16} />
          Chi tiết
        </button>
      </div>

      {ticket.previousNote !== undefined && (
        <button
          type="button"
          className="flex min-h-11 items-center gap-1.5 rounded-lg bg-amber-50 px-2 text-xs font-bold text-amber-950"
          onClick={() => onSelect(ticket.id)}
        >
          Ghi chú vừa cập nhật
          <Icon name="chevron" size={12} />
        </button>
      )}
    </div>
  )
}

