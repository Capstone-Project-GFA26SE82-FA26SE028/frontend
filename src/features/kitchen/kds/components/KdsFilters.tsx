import { useState } from 'react'
import { Icon } from '../../../../components/Icon/Icon'
import { kdsColumns } from '../constants'
import type { Ticket, Status, KdsOrder } from '../types'

type Props = {
  query: string
  setQuery: (value: string) => void
  filter: string
  setFilter: (value: string) => void
  sort: string
  setSort: (value: string) => void
  active: Ticket[]
  activeColumn?: 'all' | Status
  setActiveColumn?: (col: 'all' | Status) => void
  orders?: KdsOrder[]
}

export function KdsFilters({
  query,
  setQuery,
  filter,
  setFilter,
  sort,
  setSort,
  active,
  activeColumn = 'all',
  setActiveColumn,
  orders = [],
}: Props) {
  const [searchOpen, setSearchOpen] = useState(false)
  const totalOrders = orders.length || new Set(active.map((t) => t.order)).size
  const showSearchInput = searchOpen || query.trim().length > 0

  const handleSelectColumn = (col: 'all' | Status) => {
    setActiveColumn?.(col)
    if (col !== 'all') {
      const el = document.getElementById(`kds-column-${col}`)
      el?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
    }
  }

  return (
    <div className="mb-3 space-y-2">
      {/* 1. THANH ĐIỀU HƯỚNG CỘT CHUẨN TOUCH */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="flex flex-1 items-center gap-2 overflow-x-auto rounded-2xl border border-slate-200/90 bg-white/95 p-1.5 shadow-xs"
          role="tablist"
          aria-label="Thanh điều hướng các ô trạng thái bếp"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeColumn === 'all'}
            onClick={() => handleSelectColumn('all')}
            className={`flex min-h-12 shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all active:scale-95 ${
              activeColumn === 'all'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Icon name="grid" size={16} />
            <span>Tất cả</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-black ${
                activeColumn === 'all'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200 text-slate-800'
              }`}
            >
              {totalOrders}
            </span>
          </button>

          {kdsColumns.map((c) => {
            const count = orders.filter((o) => o.status === c.status).length
            const isSelected = activeColumn === c.status
            const toneBadge = {
              waiting: isSelected ? 'bg-amber-600 text-white' : 'bg-amber-100 text-amber-900',
              cooking: isSelected ? 'bg-sky-600 text-white' : 'bg-sky-100 text-sky-900',
              ready: isSelected ? 'bg-emerald-600 text-white' : 'bg-emerald-100 text-emerald-900',
              hold: isSelected ? 'bg-violet-600 text-white' : 'bg-violet-100 text-violet-900',
            }[c.tone]

            const activeBorder = {
              waiting: 'ring-2 ring-amber-500 bg-amber-50 text-amber-950',
              cooking: 'ring-2 ring-sky-500 bg-sky-50 text-sky-950',
              ready: 'ring-2 ring-emerald-500 bg-emerald-50 text-emerald-950',
              hold: 'ring-2 ring-violet-500 bg-violet-50 text-violet-950',
            }[c.tone]

            return (
              <button
                key={c.status}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelectColumn(c.status)}
                className={`flex min-h-12 shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all active:scale-95 ${
                  isSelected
                    ? `${activeBorder} shadow-xs font-extrabold`
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon name={c.icon} size={16} />
                <span>{c.title}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-black ${toneBadge}`}>
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        {/* Bộ lọc 1 chạm + Sắp xếp + Nút mở tìm kiếm khi cần */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div
            className="flex items-center gap-1 rounded-2xl border border-slate-200/90 bg-white p-1"
            role="group"
            aria-label="Lọc đơn bếp"
          >
            {[
              { key: 'All', label: 'Tất cả' },
              { key: 'VIP priority', label: 'VIP', icon: 'crown' as const },
              { key: 'Long wait', label: 'Trễ', icon: 'clock' as const },
            ].map((f) => (
              <button
                key={f.key}
                type="button"
                aria-pressed={filter === f.key}
                className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-bold transition-all active:scale-95 ${
                  filter === f.key
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
                onClick={() => setFilter(f.key)}
              >
                {f.icon && <Icon name={f.icon} size={15} />}
                <span>{f.label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-label="Đổi thứ tự sắp xếp đơn bếp"
            aria-pressed={sort === 'VIP first'}
            onClick={() =>
              setSort(sort === 'VIP first' ? 'By arrival time' : 'VIP first')
            }
            className={`flex min-h-11 items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-sm font-bold transition-all active:scale-95 ${
              sort === 'VIP first'
                ? 'border-amber-300 bg-amber-50 text-amber-900'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Icon name="crown" size={15} />
            <span>{sort === 'VIP first' ? 'VIP trước' : 'Theo giờ'}</span>
          </button>

          <button
            type="button"
            aria-label="Mở tìm kiếm món"
            aria-expanded={showSearchInput}
            onClick={() => setSearchOpen((open) => !open)}
            className={`flex size-11 shrink-0 items-center justify-center rounded-2xl border transition-all active:scale-95 ${
              showSearchInput
                ? 'border-emerald-400 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Icon name="search" size={18} />
          </button>
        </div>
      </div>

      {showSearchInput && (
        <div className="relative">
          <Icon
            name="search"
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            aria-label="Tìm trong màn hình bếp"
            placeholder="Tìm mã đơn, số bàn, tên món…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-h-12 w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-11 pr-12 text-sm font-medium text-slate-800 placeholder:text-slate-400 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
          {(query || searchOpen) && (
            <button
              type="button"
              aria-label="Đóng tìm kiếm"
              onClick={() => {
                setQuery('')
                setSearchOpen(false)
              }}
              className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
            >
              <Icon name="close" size={16} />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
