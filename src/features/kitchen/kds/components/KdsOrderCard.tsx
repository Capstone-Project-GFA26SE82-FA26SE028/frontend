import { kdsToneStyles } from '../constants'
import { Icon } from '../../../../components/Icon/Icon'
import { elapsed, formatOrderCode, getTicketTimeUrgency } from '../utils/format'
import { KdsDishLine } from './KdsDishLine'
import type {
  Ticket,
  Dish,
  KdsOrder,
  KdsColumnDefinition,
  KdsActions,
} from '../types'

type Props = KdsActions & {
  order: KdsOrder
  active: Ticket[]
  dishes: Dish[]
  column: KdsColumnDefinition
  now: number
  late: (ticket: Ticket) => boolean
}

export function KdsOrderCard({
  order,
  active,
  dishes,
  column,
  now,
  late,
  onSelect,
  onRecipe,
  onTransition,
}: Props) {
  const tone = kdsToneStyles[column.tone]

  // Tính toán mức độ khẩn cấp theo thời gian của từng món trong đơn
  const lineUrgencies = order.lines.map((t) =>
    getTicketTimeUrgency(t, now, late(t)),
  )
  const isAnyLate = lineUrgencies.some((u) => u.status === 'late')
  const isAnyWarning =
    !isAnyLate && lineUrgencies.some((u) => u.status === 'warning')

  // Định dạng mã đơn ngắn gọn, tránh tràn lề thẻ bếp
  const tableCode = order.lines.find((line) => line.tableCode)?.tableCode
  const orderDisplay = formatOrderCode(order.id)
  const destination = tableCode ? `Bàn ${tableCode}` : order.lines.some((line) => line.channel === 'Takeaway') ? 'Mang đi' : null

  // Đếm tiến độ món của cả đơn hàng
  const totalInOrder = active.filter((t) => t.order === order.id).length
  const readyInOrder = active.filter(
    (t) => t.order === order.id && t.status === 'Ready',
  ).length

  return (
    <article
      key={order.id}
      className={`min-w-0 rounded-xl border bg-white px-3 py-2.5 shadow-xs ${
        isAnyLate
          ? 'border-t-4 border-t-rose-500 border-slate-200/90'
          : isAnyWarning
            ? 'border-t-4 border-t-amber-500 border-slate-200/90'
            : `border-t-4 ${tone.card} border-slate-200/90`
      }`}
      aria-label={`Đơn ${column.title}, ${order.lines.length} dòng món`}
    >
      {/* Header vé đơn hàng tối giản, dễ đọc từ xa */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {destination && (
            <span className="rounded-md bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">{destination}</span>
          )}
          <span
            className="truncate text-base font-black tracking-tight text-slate-900"
            title={`Mã đơn: ${order.id}`}
          >
            {orderDisplay}
          </span>
          {totalInOrder > 1 && (
            <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
              {readyInOrder}/{totalInOrder} xong
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {order.vip && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-extrabold text-amber-900">
              <Icon name="crown" size={12} className="text-amber-600" />
              VIP
            </span>
          )}

          {/* Badge Thời gian trôi qua */}
          {column.status === 'Ready' ? null : isAnyLate ? (
            <span className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-extrabold text-rose-700 whitespace-nowrap">
              <Icon name="clock" size={13} className="text-rose-600" />
              {elapsed(order.created, now)}
            </span>
          ) : isAnyWarning ? (
            <span className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-extrabold text-amber-800 whitespace-nowrap">
              <Icon name="clock" size={13} className="text-amber-600" />
              {elapsed(order.created, now)}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-0.5 text-xs font-bold text-slate-700 tabular-nums whitespace-nowrap">
              <Icon name="clock" size={13} className="text-slate-500" />
              {elapsed(order.created, now)}
            </span>
          )}
        </div>
      </div>

      {/* Danh sách từng dòng món */}
      <div className="divide-y divide-dashed divide-slate-100">
        {order.lines.map((ticket) => {
          const dish = dishes.find((item) => item.id === ticket.dishId)
          return dish ? (
            <KdsDishLine
              key={ticket.id}
              ticket={ticket}
              dish={dish}
              now={now}
              onSelect={onSelect}
              onRecipe={onRecipe}
              onTransition={onTransition}
            />
          ) : null
        })}
      </div>
    </article>
  )
}

