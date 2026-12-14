import { Link } from 'react-router-dom'
import { useAppSelector } from '../../../../app/hooks'
import { Icon } from '../../../../components/Icon/Icon'
import { OverviewOperations } from '../components/OverviewOperations'
import { OverviewSales } from '../components/OverviewSales'
import { useManagerOverview } from '../hooks/useManagerOverview'

const shortcuts = [
  { path: 'orders', label: 'Đơn hàng', icon: 'receipt' },
  { path: 'table-monitoring', label: 'Theo dõi bàn', icon: 'table' },
  { path: 'kitchen-monitoring', label: 'Theo dõi bếp', icon: 'service' },
  { path: 'payments', label: 'Thanh toán', icon: 'coin' },
]

const sections = [
  { title: 'Thực đơn và giá bán', icon: 'utensils', links: [
    { path: 'menu/items', label: 'Món ăn' },
    { path: 'menu/categories', label: 'Danh mục' },
    { path: 'menu/prices', label: 'Giá bán' },
  ] },
  { title: 'Nguyên liệu và giá vốn', icon: 'clipboard', links: [
    { path: 'ingredients', label: 'Nguyên liệu' },
    { path: 'recipes', label: 'Công thức và định mức' },
    { path: 'food-cost', label: 'Giá vốn món ăn' },
  ] },
  { title: 'Theo dõi kho', icon: 'box', links: [
    { path: 'stock', label: 'Tổng quan tồn kho' },
    { path: 'stock-history', label: 'Biến động và lô hàng' },
    { path: 'stock-variance', label: 'Tiêu hao và chênh lệch' },
  ] },
]

export function ManagerOverview() {
  const user = useAppSelector(state => state.auth.session?.user)
  const stats = useManagerOverview(user?.userId, user?.restaurantId ?? undefined)
  const indicators = [
    { label: 'Danh mục', value: stats.data?.categories, icon: 'grid', path: 'menu/categories' },
    { label: 'Món ăn', value: stats.data?.items, icon: 'utensils', path: 'menu/items' },
    { label: 'Đang bán', value: stats.data?.selling, icon: 'check', path: 'menu/items' },
    { label: 'Cấu hình giá', value: stats.data?.prices, icon: 'coin', path: 'menu/prices' },
  ]

  return (
    <div className="space-y-5 sm:space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 rounded-2xl bg-[#123d31] p-5 text-white sm:p-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Tổng quan nhà hàng</h1>
          <p className="mt-2 text-sm text-emerald-50">Xin chào, {user?.fullName || user?.userName || 'Quản lý'}</p>
        </div>
        <Link to="/manager/reports" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-emerald-900 hover:bg-emerald-50">
          <Icon name="chart" size={18} /> Báo cáo
        </Link>
      </header>

      <section aria-label="Tổng quan thực đơn" aria-busy={stats.isPending}>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {indicators.map(item => (
            <Link to={`/manager/${item.path}`} key={item.label}
              className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 hover:border-emerald-400 sm:p-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-800 sm:size-11">
                <Icon name={item.icon} size={20} />
              </span>
              <div>
                <p className="text-xs font-medium text-slate-600 sm:text-sm">{item.label}</p>
                <p className="mt-0.5 text-xl font-bold tabular-nums text-slate-900 sm:text-2xl">{item.value ?? '—'}</p>
              </div>
            </Link>
          ))}
        </div>
        {stats.isError && (
          <div className="mt-2 flex items-center gap-2 text-sm text-slate-600">
            <p role="alert">Chưa tải được số liệu thực đơn.</p>
            <button type="button" className="font-semibold text-emerald-800 underline"
              onClick={() => void stats.refetch()}>Thử lại</button>
          </div>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(15rem,1fr)]">
        <OverviewSales restaurantId={user?.restaurantId ?? ''} userId={user?.userId ?? ''} />
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
          <h2 className="mb-3 text-lg font-semibold text-slate-900">Vận hành</h2>
          <ul className="divide-y divide-slate-100">
            {shortcuts.map(link => (
              <li key={link.path}>
                <Link to={`/manager/${link.path}`} className="flex items-center gap-3 rounded-lg px-2 py-2.5 text-sm font-medium text-slate-700 hover:bg-emerald-50">
                  <span className="grid size-8 place-items-center rounded-lg bg-slate-100 text-emerald-800"><Icon name={link.icon} size={17} /></span>
                  <span className="flex-1">{link.label}</span>
                  <Icon name="chevron" size={15} className="text-slate-400" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <OverviewOperations catalog={stats.data} pending={stats.isPending} failed={stats.isError}
        onRetry={() => void stats.refetch()} />

      <div className="grid gap-4 md:grid-cols-3">
        {sections.map(section => (
          <section key={section.title} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <h2 className="mb-3 flex items-center gap-2 font-semibold text-slate-900">
              <Icon name={section.icon} size={19} className="shrink-0 text-emerald-800" /> {section.title}
            </h2>
            <ul className="divide-y divide-slate-100">
              {section.links.map(link => (
                <li key={link.path}>
                  <Link to={`/manager/${link.path}`} className="flex items-center justify-between gap-2 rounded-md py-2.5 text-sm text-slate-700 hover:text-emerald-800 hover:underline">
                    {link.label}<Icon name="chevron" size={14} className="shrink-0 text-slate-400" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
