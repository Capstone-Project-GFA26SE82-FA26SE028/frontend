import { Icon } from '../../../../components/Icon/Icon'
import { clock, elapsed, getTicketTimeUrgency } from '../utils/format'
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
  now,
  late,
  onSelect,
  onRecipe,
  onTransition,
}: Props) {
  const isLate = late(ticket)
  const urgency = getTicketTimeUrgency(ticket, now, isLate)

  const isCooking = ticket.status === 'Cooking'
  const isReady = ticket.status === 'Ready'
  const isHold = ticket.status === 'Hold'

  // Kiểu màu sắc theo mức độ khẩn cấp (Bình thường / Gần hết giờ / Quá giờ)
  const urgencyBadgeStyle =
    urgency.status === 'late'
      ? 'border border-rose-200 bg-rose-50 text-rose-700 font-extrabold animate-pulse'
      : urgency.status === 'warning'
        ? 'border border-amber-200 bg-amber-50 text-amber-800 font-bold'
        : 'bg-slate-100 text-slate-600 font-medium'

  const quantityBgStyle =
    urgency.status === 'late'
      ? 'border-2 border-rose-500 bg-rose-50 text-rose-800'
      : urgency.status === 'warning'
        ? 'border-2 border-amber-500 bg-amber-50 text-amber-900'
        : 'bg-slate-900 text-white'

  const canTransition = !isHold && !isReady

  const dishContent = (
    <>
      {/* Số lượng lớn + Tên món + Trạng thái thời hạn */}
      <div className="flex items-start gap-3">
        <div
          className={`flex size-12 shrink-0 items-center justify-center rounded-2xl text-xl font-black shadow-2xs transition-colors ${quantityBgStyle}`}
        >
          ×{ticket.quantity}
        </div>

        <div className="min-w-0 flex-1">
          <h4 className="text-base font-extrabold leading-snug text-slate-900">
            {dish.name}
          </h4>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs tabular-nums ${urgencyBadgeStyle}`}
            >
              <Icon name="clock" size={12} />
              <span>{urgency.label}</span>
            </span>
            {ticket.priority ? (
              <span className="inline-flex items-center rounded-lg border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-extrabold text-amber-900">
                Ưu tiên {ticket.priority}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Thời gian nấu (Khi đang nấu) */}
      {isCooking && (
        <div className="mt-2.5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="flex items-center gap-1.5 text-slate-700">
              <Icon
                name="fire"
                size={14}
                className={
                  urgency.status === 'late'
                    ? 'text-rose-600'
                    : urgency.status === 'warning'
                      ? 'text-amber-600'
                      : 'text-sky-600'
                }
              />
              Đang nấu {elapsed(ticket.started || ticket.created, now)}
            </span>
            {ticket.estimatedMinutes ? (
              <span className="text-xs font-semibold text-slate-500">
                Định mức {ticket.estimatedMinutes}p
              </span>
            ) : null}
          </div>
          {urgency.progressPercent !== undefined && (
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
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
      )}

      {/* Thông tin hoàn thành (Khi đã xong) */}
      {isReady && (
        <div className="mt-2.5 flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/80 py-2 text-xs font-bold text-emerald-800">
          <Icon name="check" size={15} className="text-emerald-600" />
          <span>Xong lúc {clock(ticket.finished || now)}</span>
        </div>
      )}

      {/* Yêu cầu đặc biệt / Ghi chú & Option từ khách */}
      <KdsNoteBox note={ticket.note} className="mt-2.5" />

      {/* Dải trạng thái cuối thẻ */}
      <div className="mt-3">
        {isHold ? (
          <div className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2 text-sm font-extrabold text-violet-800">
            <Icon name="clock" size={16} />
            <span>Chờ lệnh lên món</span>
          </div>
        ) : isReady ? (
          <div className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-extrabold text-emerald-800">
            <Icon name="check" size={17} />
            <span>Đã xong · Chờ bưng</span>
          </div>
        ) : (
          <div
            className={`flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-extrabold text-white shadow-xs ${
              isCooking ? 'bg-sky-600' : 'bg-emerald-700'
            }`}
          >
            <Icon name={isCooking ? 'check' : 'fire'} size={18} />
            <span>{isCooking ? 'Báo đã xong' : 'Bắt đầu nấu'}</span>
          </div>
        )}
      </div>
    </>
  )

  return (
    <div data-ticket-id={ticket.id} className="pt-3.5 pb-2.5">
      <div className="flex items-start gap-2.5">
        {/* Vùng chạm chính: chạm trực tiếp vào thẻ món để bắt đầu nấu / báo xong */}
        <button
          type="button"
          className="min-w-0 flex-1 rounded-2xl p-1.5 -m-1.5 text-left transition-all hover:bg-slate-50 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-emerald-600"
          aria-label={
            canTransition
              ? `${isCooking ? 'Báo đã xong' : 'Bắt đầu nấu'} ${dish.name}`
              : `Chi tiết ${dish.name}`
          }
          onClick={() => (canTransition ? onTransition(ticket) : onSelect(ticket.id))}
        >
          {dishContent}
        </button>

        {/* Cột nút phụ tách riêng: Công thức & Chi tiết */}
        <div className="flex shrink-0 flex-col gap-2">
          <button
            type="button"
            className="relative size-14 shrink-0 overflow-hidden rounded-2xl border border-slate-200 shadow-2xs transition-transform active:scale-95"
            aria-label={`Xem công thức ${dish.name}`}
            onClick={() => onRecipe(dish.id)}
          >
            <img
              src={dish.image}
              alt={dish.name}
              className="size-full object-cover"
            />
            <span className="absolute bottom-1 right-1 flex size-6 items-center justify-center rounded-lg bg-white/95 text-slate-800 shadow-sm">
              <Icon name="receipt" size={13} />
            </span>
          </button>

          <button
            type="button"
            className="flex h-11 w-14 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 active:scale-95"
            onClick={() => onSelect(ticket.id)}
            aria-label={`Chi tiết ${dish.name}`}
          >
            <Icon name="settings" size={18} />
          </button>
        </div>
      </div>

      {/* Thông báo nếu có cập nhật ghi chú trước đó */}
      {ticket.previousNote !== undefined && (
        <button
          type="button"
          className="mt-2 flex min-h-9 items-center gap-1.5 text-xs font-bold text-sky-700"
          onClick={() => onSelect(ticket.id)}
        >
          <span className="size-1.5 rounded-full bg-sky-500" />
          Ghi chú vừa cập nhật · Bấm để xem
          <Icon name="chevron" size={12} />
        </button>
      )}
    </div>
  )
}

