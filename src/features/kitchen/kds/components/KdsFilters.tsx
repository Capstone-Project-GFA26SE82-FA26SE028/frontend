import { Icon } from '../../../../components/Icon/Icon'
import { kdsColumns, kdsToneStyles } from '../constants'
import type { KdsOrder, Status } from '../types'

type Props = {
  query: string
  setQuery: (value: string) => void
  filter: string
  setFilter: (value: string) => void
  sort: string
  setSort: (value: string) => void
  activeColumn: 'all' | Status
  setActiveColumn: (column: 'all' | Status) => void
  orders: KdsOrder[]
  lateCount: number
}

export function KdsFilters({
  query, setQuery, filter, setFilter, sort, setSort,
  activeColumn, setActiveColumn, orders, lateCount,
}: Props) {
  const totalOrders = new Set(orders.map((order) => order.id)).size
  const buttonClass = 'flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-sm font-bold focus-visible:outline-2 focus-visible:outline-emerald-700'
  const inputClass = 'min-h-11 rounded-xl border border-slate-300 bg-white px-2.5 text-sm font-semibold text-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-700'

  return (
    <div className="mb-2 space-y-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
      <div role="group" aria-label="Hiển thị theo trạng thái" className="flex gap-1.5 overflow-x-auto p-0.5">
        <button
          type="button"
          aria-pressed={activeColumn === 'all'}
          onClick={() => setActiveColumn('all')}
          className={`${buttonClass} ${activeColumn === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-800 hover:bg-slate-200'}`}
        >
          <Icon name="grid" size={16} />
          Tất cả <span className="tabular-nums">{totalOrders}</span>
        </button>
        {kdsColumns.map((column) => (
          <button
            key={column.status}
            type="button"
            aria-pressed={activeColumn === column.status}
            onClick={() => setActiveColumn(column.status)}
            className={`${buttonClass} ${kdsToneStyles[column.tone].badge} ${activeColumn === column.status ? 'ring-2 ring-inset ring-current' : 'hover:brightness-95'}`}
          >
            <Icon name={column.icon} size={16} />
            {column.title}
            <span className="tabular-nums">{orders.filter((order) => order.status === column.status).length}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-44 flex-1">
          <Icon name="search" size={17} className="pointer-events-none absolute left-3 top-3.5 text-slate-500" />
          <input
            type="search"
            aria-label="Tìm đơn bếp"
            placeholder="Tìm mã đơn, số bàn hoặc tên món"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className={`${inputClass} w-full pl-9`}
          />
        </div>
        <select
          aria-label="Lọc đơn bếp"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className={`${inputClass} ${lateCount > 0 ? 'border-rose-200 text-rose-900' : ''}`}
        >
          <option value="All">Mọi đơn</option>
          <option value="Long wait">Trễ giờ ({lateCount} món)</option>
          <option value="VIP priority">Đơn ưu tiên</option>
        </select>
        <select
          aria-label="Sắp xếp đơn bếp"
          value={sort}
          onChange={(event) => setSort(event.target.value)}
          className={inputClass}
        >
          <option value="Needs attention">Cần xử lý trước</option>
          <option value="By arrival time">Theo giờ vào</option>
          <option value="VIP first">Ưu tiên trước</option>
        </select>
      </div>
    </div>
  )
}
