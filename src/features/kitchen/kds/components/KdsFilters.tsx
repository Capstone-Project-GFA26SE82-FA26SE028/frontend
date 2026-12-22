import { useState } from 'react'
import { Icon } from '../../../../components/Icon/Icon'
import { kdsColumns } from '../constants'
import type { Ticket, Status } from '../types'

type Props = {
  query: string
  setQuery: (value: string) => void
  filter: 'All' | 'Long wait'
  setFilter: (value: 'All' | 'Long wait') => void
  active: Ticket[]
  lateCount?: number
  activeColumn?: 'all' | Status
  setActiveColumn?: (col: 'all' | Status) => void
}

export function KdsFilters({
  query,
  setQuery,
  filter,
  setFilter,
  active,
  lateCount = 0,
  activeColumn = 'all',
  setActiveColumn,
}: Props) {
  const [searchOpen, setSearchOpen] = useState(false)
  const totalTickets = active.length
  const showSearchInput = searchOpen || query.trim().length > 0

  const handleSelectColumn = (col: 'all' | Status) => {
    setActiveColumn?.(col)
  }

  return (
    <div className="mb-3 space-y-2">
      {/* 1. THANH LỌC TRẠNG THÁI MÓN CHUẨN TOUCH */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="flex flex-1 items-center gap-2 overflow-x-auto rounded-2xl border border-slate-200/90 bg-white/95 p-1.5 shadow-xs"
          role="tablist"
          aria-label="Lọc theo trạng thái món bếp"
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
              {totalTickets}
            </span>
          </button>

          {kdsColumns.map((c) => {
            const count = active.filter((t) => t.status === c.status).length
            const isSelected = activeColumn === c.status
            const toneBadge = {
              waiting: isSelected ? 'bg-slate-700 text-white' : 'bg-slate-200/80 text-slate-800',
              cooking: isSelected ? 'bg-sky-600 text-white' : 'bg-sky-100 text-sky-900',
              ready: isSelected ? 'bg-emerald-600 text-white' : 'bg-emerald-100 text-emerald-900',
              hold: isSelected ? 'bg-violet-600 text-white' : 'bg-violet-100 text-violet-900',
            }[c.tone]

            const activeBorder = {
              waiting: 'ring-2 ring-slate-600 bg-slate-100 text-slate-900',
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

        {/* Bộ lọc 1 chạm + Nút mở tìm kiếm khi cần */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div
            className="flex items-center gap-1 rounded-2xl border border-slate-200/90 bg-white p-1"
            role="group"
            aria-label="Lọc đơn bếp"
          >
            {(
              [
                { key: 'All', label: 'Tất cả đơn', title: 'Hiển thị tất cả món' },
                {
                  key: 'Long wait',
                  label: 'Món trễ',
                  title: 'Món chờ ≥10 phút hoặc đang nấu quá giờ',
                  icon: 'clock' as const,
                },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                title={f.title}
                aria-pressed={filter === f.key}
                className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-bold transition-all active:scale-95 ${
                  filter === f.key
                    ? f.key === 'Long wait'
                      ? 'bg-rose-700 text-white shadow-xs'
                      : 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
                onClick={() => setFilter(f.key)}
              >
                {'icon' in f && <Icon name={f.icon} size={15} />}
                <span>{f.label}</span>
                {f.key === 'Long wait' && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-xs font-black tabular-nums ${
                      filter === 'Long wait'
                        ? 'bg-white/25 text-white'
                        : lateCount > 0
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {lateCount}
                  </span>
                )}
              </button>
            ))}
          </div>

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
