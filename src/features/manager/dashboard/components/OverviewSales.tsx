import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Icon } from '../../../../components/Icon/Icon'
import { formatCurrency } from '../../../../utils/currency'
import { getReport } from '../../reports/api/reportApi'
import { reportPreset } from '../../reports/utils/reportPreset'
import { reportTime } from '../../reports/utils/reportTime'

const dateLabel = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'Asia/Saigon',
})

export function OverviewSales({ restaurantId, userId }: { restaurantId: string; userId: string }) {
  const { from, to } = reportPreset('7d')
  const sales = useQuery({
    queryKey: ['manager-overview-sales', userId, restaurantId, from, to],
    queryFn: ({ signal }) => getReport(restaurantId, 'sales', {
      from: reportTime(from), to: reportTime(to), groupBy: 'day',
      channel: 'all', methodCode: 'all', shift: 'all',
    }, signal),
    enabled: Boolean(restaurantId),
    staleTime: 60_000,
    retry: false,
  })
  const totals = sales.data?.totals
  const days = sales.data?.groups ?? []
  const amounts = days.map(day => day.totals.netCollections.knownAmount)
  const min = Math.min(0, ...amounts)
  const max = Math.max(1, ...amounts)
  const range = max - min
  const baseline = -min / range * 100

  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6" aria-labelledby="overview-sales">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="overview-sales" className="text-lg font-semibold text-slate-900">Thu ròng 7 ngày</h2>
          <p className="mt-1 text-sm text-slate-500">Tổng thu sau khi trừ hoàn tiền</p>
        </div>
        <Link to="/manager/reports" className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 hover:underline">
          Xem báo cáo <Icon name="arrow" size={16} />
        </Link>
      </div>
      {!restaurantId ? (
        <p className="mt-6 text-sm text-slate-500">Tài khoản chưa được gán nhà hàng.</p>
      ) : sales.isPending ? (
        <p role="status" className="mt-6 text-sm text-slate-500">Đang tải số liệu…</p>
      ) : sales.isError ? (
        <div className="mt-6 flex flex-wrap items-center gap-3 text-sm">
          <p role="alert">Chưa tải được số liệu thu ròng.</p>
          <button type="button" className="btn-secondary" onClick={() => void sales.refetch()}>Thử lại</button>
        </div>
      ) : totals && (
        <>
          <dl className="my-5 flex flex-wrap gap-x-8 gap-y-3 border-b border-slate-100 pb-4">
            <div>
              <dt className="text-xs font-medium text-slate-500">Đã ghi nhận</dt>
              <dd className="mt-1 text-2xl font-bold tabular-nums text-emerald-900 sm:text-3xl">{formatCurrency(totals.netCollections.knownAmount)}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Đơn đã thanh toán</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{totals.paidOrders.count ?? totals.paidOrders.knownCount}</dd>
            </div>
          </dl>
          {days.length ? (
            <ul className="flex gap-2 sm:gap-3" aria-label="Thu ròng theo ngày">
              {days.map(day => {
                const value = day.totals.netCollections.knownAmount
                const date = new Date(day.key)
                const label = Number.isNaN(date.getTime()) ? day.key : dateLabel.format(date)
                return (
                  <li key={day.key} className="min-w-0 flex-1 text-center" title={`${label} · ${formatCurrency(value)}`}>
                    <div className="relative h-28 border-b border-slate-200 bg-slate-50/70">
                      <div className={`absolute inset-x-1 rounded-sm sm:inset-x-2 ${value < 0 ? 'bg-amber-500' : 'bg-emerald-700'}`}
                        style={{ bottom: `${value < 0 ? baseline + value / range * 100 : baseline}%`, height: `${Math.abs(value) / range * 100}%` }} />
                    </div>
                    <span className="mt-2 block truncate text-xs tabular-nums text-slate-500">{label}</span>
                    <span className="sr-only">{formatCurrency(value)}</span>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="py-5 text-sm text-slate-500">Chưa có giao dịch trong kỳ.</p>
          )}
        </>
      )}
    </section>
  )
}
