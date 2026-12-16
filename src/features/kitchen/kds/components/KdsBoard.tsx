import { Icon } from '../../../../components/Icon/Icon'
import { kdsColumns } from '../constants'
import { KdsOrderCard } from './KdsOrderCard'
import type { KdsBoardProps } from '../types'

export function KdsBoard({
  tickets,
  active,
  dishes,
  now,
  late,
  isFiltered,
  activeColumn = 'all',
  onSelect,
  onRecipe,
  onTransition,
}: KdsBoardProps) {
  const activeColMeta =
    activeColumn === 'all'
      ? null
      : kdsColumns.find((c) => c.status === activeColumn) ?? null

  return (
    <section
      aria-label="Danh sách thẻ món bếp"
      className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white/90 shadow-xs"
    >
      <div className="min-h-0 flex-1 overflow-y-auto p-3.5">
        {tickets.length > 0 ? (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-[repeat(auto-fill,minmax(300px,1fr))]">
            {tickets.map((ticket) => (
              <KdsOrderCard
                key={ticket.id}
                ticket={ticket}
                active={active}
                dishes={dishes}
                now={now}
                late={late}
                onSelect={onSelect}
                onRecipe={onRecipe}
                onTransition={onTransition}
              />
            ))}
          </div>
        ) : (
          <div className="flex h-full min-h-60 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300/80 bg-slate-50/70 p-6 text-center text-slate-500">
            <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-2xs">
              <Icon name={activeColMeta?.icon || 'clipboard'} size={22} />
            </div>
            <strong className="text-sm font-bold text-slate-700">
              {isFiltered || activeColumn !== 'all'
                ? 'Không có món phù hợp'
                : 'Bếp hiện chưa có món nào'}
            </strong>
            <p className="mt-1 max-w-64 text-xs text-slate-500">
              {isFiltered || activeColumn !== 'all'
                ? 'Thử đổi bộ lọc trạng thái hoặc từ khóa tìm kiếm.'
                : 'Món gọi mới sẽ tự động xuất hiện tại đây.'}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
