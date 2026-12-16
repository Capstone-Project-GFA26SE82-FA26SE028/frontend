import { kdsColumns, kdsToneStyles } from '../constants'
import { formatOrderCode, getTicketTimeUrgency } from '../utils/format'
import { KdsDishLine } from './KdsDishLine'
import type { Ticket, Dish, KdsActions } from '../types'

type Props = KdsActions & {
  ticket: Ticket
  active: Ticket[]
  dishes: Dish[]
  now: number
  late: (ticket: Ticket) => boolean
}

export function KdsOrderCard({
  ticket,
  active,
  dishes,
  now,
  late,
  onSelect,
  onRecipe,
  onTransition,
}: Props) {
  const column =
    kdsColumns.find((c) => c.status === ticket.status) ?? kdsColumns[0]
  const tone = kdsToneStyles[column.tone]
  const dish = dishes.find((item) => item.id === ticket.dishId)
  if (!dish) return null

  const urgency = getTicketTimeUrgency(ticket, now, late(ticket))
  const isLate = urgency.status === 'late'
  const isWarning = !isLate && urgency.status === 'warning'

  const orderDisplay = formatOrderCode(
    ticket.order,
    ticket.tableCode,
    ticket.channel,
  )
  const totalInOrder = active.filter((t) => t.order === ticket.order).length
  const readyInOrder = active.filter(
    (t) => t.order === ticket.order && t.status === 'Ready',
  ).length

  const borderStyle = isLate
    ? 'kds-card-late'
    : isWarning
      ? 'kds-card-warning'
      : 'border'

  return (
    <article
      data-status={ticket.status}
      className={`flex h-full min-w-0 flex-col rounded-2xl p-4 shadow-xs transition-colors duration-200 ${tone.card} ${borderStyle}`}
      aria-label={`Món ${dish.name}, ${orderDisplay}, trạng thái ${column.title}`}
    >
      {/* Header thẻ: Tên bàn luôn hiển thị đầy đủ + Badge trạng thái */}
      <div className={`flex items-center justify-between gap-2 border-b pb-2.5 ${tone.divider}`}>
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="whitespace-nowrap text-lg font-black tracking-tight text-slate-900"
            title={
              ticket.tableCode
                ? `Bàn ${ticket.tableCode} · Mã đơn: ${ticket.order}`
                : `Mã đơn: ${ticket.order}`
            }
          >
            {orderDisplay}
          </span>
          {totalInOrder > 1 && (
            <span className="shrink-0 rounded-md bg-white/80 px-1.5 py-0.5 text-xs font-bold text-slate-600">
              {readyInOrder}/{totalInOrder}
            </span>
          )}
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${tone.badge}`}
        >
          <span className={`size-1.5 rounded-full ${tone.dot}`} />
          {column.title}
        </span>
      </div>

      {/* Nội dung món */}
      <div className="flex flex-1 flex-col">
        <KdsDishLine
          ticket={ticket}
          dish={dish}
          column={column}
          now={now}
          late={late}
          onSelect={onSelect}
          onRecipe={onRecipe}
          onTransition={onTransition}
        />
      </div>
    </article>
  )
}
