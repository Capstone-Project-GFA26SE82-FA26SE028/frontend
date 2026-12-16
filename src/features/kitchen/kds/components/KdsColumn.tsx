import { useRef, type PointerEvent } from 'react'
import { kdsToneStyles } from '../constants'
import { Icon } from '../../../../components/Icon/Icon'
import { KdsOrderCard } from './KdsOrderCard'
import type { KdsBoardProps, KdsColumnDefinition } from '../types'

type Props = Omit<KdsBoardProps, 'shown'> & {
  column: KdsColumnDefinition
  items: KdsBoardProps['shown']
}

export function KdsColumn({
  column,
  items,
  active,
  dishes,
  now,
  late,
  isFiltered,
  onSelect,
  onRecipe,
  onTransition,
}: Props) {
  const drag = useRef<{ pointerId: number; lastY: number; direction: 1 | -1 | null } | null>(null)
  const hideScrollbar = column.status === 'Ready'
  const tone = kdsToneStyles[column.tone]
  const totalPortions = items.reduce(
    (n, order) => n + order.lines.reduce((sum, t) => sum + t.quantity, 0),
    0,
  )

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    drag.current = null
    const list = event.currentTarget
    if (!hideScrollbar || event.pointerType !== 'mouse' || event.button !== 0 || list.scrollHeight <= list.clientHeight) return

    drag.current = { pointerId: event.pointerId, lastY: event.clientY, direction: null }
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current
    if (!current || current.pointerId !== event.pointerId || !(event.buttons & 1)) return

    const distance = event.clientY - current.lastY
    const list = event.currentTarget
    if (current.direction === null) {
      if (Math.abs(distance) < 5) return
      // At the top, pulling down also advances the list.
      current.direction = list.scrollTop === 0 && distance > 0 ? 1 : -1
      list.setPointerCapture(event.pointerId)
    }

    list.scrollTop += distance * current.direction
    current.lastY = event.clientY
  }

  return (
    <section
      id={`kds-column-${column.status}`}
      className={`flex h-full min-h-0 min-w-0 snap-start flex-col overflow-hidden rounded-2xl border shadow-xs ${tone.column}`}
      data-status={column.status}
      key={column.status}
      aria-label={column.title}
    >
      {/* Column Header */}
      <div className={`shrink-0 px-3 py-2.5 text-white ${tone.header}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-xl bg-white/20 text-white shadow-xs">
              <Icon name={column.icon} size={18} />
            </span>
            <h2 className="text-lg font-extrabold tracking-tight">{column.title}</h2>
          </div>
          <div className="flex items-center gap-2">
            {totalPortions > 0 && (
              <span className="hidden sm:inline-block rounded-lg bg-black/15 px-2 py-0.5 text-xs font-bold text-white/95">
                {totalPortions} phần
              </span>
            )}
            <span className="flex min-w-8 items-center justify-center rounded-xl bg-white/25 px-2.5 py-0.5 text-base font-black text-white shadow-xs">
                <span className="sr-only">Số đơn </span>{items.length}
            </span>
          </div>
        </div>
      </div>

      {/* Tickets List - Cuộn độc lập bên trong mỗi ô */}
      <div
        className={`flex min-h-0 flex-1 flex-col gap-3 p-3 overflow-y-auto ${
          hideScrollbar ? 'cursor-grab select-none active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden' : ''
        }`}
        tabIndex={0}
        role="region"
        aria-label={`Danh sách ${column.title.toLowerCase()}`}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerLeave={() => {
          if (drag.current?.direction == null) drag.current = null
        }}
        onPointerCancel={() => { drag.current = null }}
        onDragStart={hideScrollbar ? (event) => event.preventDefault() : undefined}
        onClickCapture={(event) => {
          if (drag.current?.direction && event.detail > 0) {
            event.preventDefault()
            event.stopPropagation()
            drag.current = null
          }
        }}
      >
        {items.map((order) => (
          <KdsOrderCard
            key={order.id}
            order={order}
            active={active}
            dishes={dishes}
            column={column}
            now={now}
            late={late}
            onSelect={onSelect}
            onRecipe={onRecipe}
            onTransition={onTransition}
          />
        ))}

        {/* Empty state */}
        {!items.length && (
          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300/80 bg-white/60 p-6 text-center text-slate-500">
            <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Icon name={column.icon} size={22} />
            </div>
            <strong className="text-sm font-bold text-slate-700">
              {isFiltered
                ? 'Không có món phù hợp'
                : column.status === 'Pending'
                  ? 'Đã xong hết món chờ'
                  : column.status === 'Hold'
                    ? 'Không có món tạm hoãn'
                    : column.status === 'Cooking'
                      ? 'Bếp đang sẵn sàng'
                      : 'Chưa có món xong'}
            </strong>
            <p className="mt-1 text-xs text-slate-500 max-w-52">
              {isFiltered
                ? 'Thử thay đổi từ khóa hoặc bộ lọc.'
                : column.status === 'Hold'
                  ? 'Món giữ theo đợt sẽ hiển thị tại đây.'
                  : column.status === 'Ready'
                    ? 'Món nấu xong sẽ chờ phục vụ lấy tại đây.'
                    : 'Món gọi mới sẽ tự động xuất hiện.'}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
