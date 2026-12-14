import { Link } from 'react-router-dom'
import { useKitchenSummary } from '../../kitchen-monitoring/hooks/useKitchenTasks'
import { useStock } from '../../stock-overview/hooks/useStock'

type Bar = { label: string; count: number; tone: string }

function StatusChart({ title, href, bars, pending, failed, onRetry }: {
  title: string
  href: string
  bars?: Bar[]
  pending: boolean
  failed: boolean
  onRetry: () => void
}) {
  const total = bars?.reduce((sum, bar) => sum + bar.count, 0) ?? 0
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold text-slate-900">{title}</h2>
        <Link to={href} className="shrink-0 text-xs font-semibold text-emerald-800 hover:underline">Xem chi tiết</Link>
      </div>
      {pending ? <p role="status" className="mt-4 text-sm text-slate-500">Đang tải…</p> : failed ? (
        <div className="mt-4 text-sm text-slate-600">
          <p role="alert">Chưa tải được số liệu.</p>
          <button type="button" className="mt-2 font-semibold text-emerald-800 underline" onClick={onRetry}>Thử lại</button>
        </div>
      ) : bars ? (
        <>
          <div aria-hidden="true" className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-slate-100">
            {bars.map(bar => (
              <span key={bar.label} className={bar.tone} style={{ width: `${total ? bar.count / total * 100 : 0}%` }} />
            ))}
          </div>
          <ul className="mt-3 space-y-2">
            {bars.map(bar => (
              <li key={bar.label} className="flex items-center gap-2 text-sm">
                <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${bar.tone}`} />
                <span className="flex-1 text-slate-600">{bar.label}</span>
                <strong className="tabular-nums text-slate-900">{bar.count}</strong>
              </li>
            ))}
          </ul>
        </>
      ) : <p className="mt-4 text-sm text-slate-500">Chưa có số liệu.</p>}
    </section>
  )
}

export function OverviewOperations({ catalog, pending, failed, onRetry }: {
  catalog?: { items: number; selling: number }
  pending: boolean
  failed: boolean
  onRetry: () => void
}) {
  const kitchen = useKitchenSummary()
  const stock = useStock()
  const ingredients = stock.data?.filter(item => item.isActive)
  const lowStock = ingredients?.filter(item => item.isLowStock).length ?? 0
  const menu = catalog ? [
    { label: 'Đang bán', count: catalog.selling, tone: 'bg-emerald-600' },
    { label: 'Trạng thái khác', count: Math.max(0, catalog.items - catalog.selling), tone: 'bg-slate-400' },
  ] : undefined

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <StatusChart title="Tiến độ bếp" href="/manager/kitchen-monitoring"
        pending={kitchen.isLoading} failed={kitchen.isError} onRetry={() => void kitchen.refetch()}
        bars={kitchen.data && [
          { label: 'Đang chờ', count: kitchen.data.pendingCount, tone: 'bg-amber-500' },
          { label: 'Đang nấu', count: kitchen.data.cookingCount, tone: 'bg-sky-600' },
          { label: 'Món đã xong', count: kitchen.data.readyCount, tone: 'bg-emerald-600' },
        ]} />
      <StatusChart title="Tình trạng nguyên liệu" href="/manager/stock"
        pending={stock.isLoading} failed={stock.isError} onRetry={() => void stock.refetch()}
        bars={ingredients && [
          { label: 'Dưới ngưỡng tồn', count: lowStock, tone: 'bg-amber-500' },
          { label: 'Tồn kho ổn định', count: ingredients.length - lowStock, tone: 'bg-emerald-600' },
        ]} />
      <StatusChart title="Tình trạng thực đơn" href="/manager/menu/items"
        pending={pending} failed={failed} onRetry={onRetry} bars={menu} />
    </div>
  )
}
