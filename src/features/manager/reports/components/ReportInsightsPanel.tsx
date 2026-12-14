import { useQuery } from '@tanstack/react-query'
import { Panel } from '../../../../components/Panel/Panel'
import { formatCurrency } from '../../../../utils/currency'
import { getReportInsights, type ReportInsightsFilters } from '../api/reportInsightsApi'

export function ReportInsightsPanel({ restaurantId, filters }: {
  restaurantId: string
  filters: ReportInsightsFilters
}) {
  const { from, to, channel, methodCode, shift } = filters
  const query = useQuery({
    queryKey: ['manager-report-insights', restaurantId, from, to, channel, methodCode, shift],
    queryFn: ({ signal }) => getReportInsights(restaurantId, filters, signal),
    enabled: false,
    retry: false,
  })
  const report = query.data
  const maxOrders = Math.max(1, ...(report?.hourlyTraffic.map(slot => slot.paidOrders) ?? []))

  return (
    <Panel className="mb-5 space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">AI phân tích báo cáo</h2>
        <button type="button" className="btn-secondary" disabled={query.isFetching}
          onClick={() => void query.refetch()}>
          {query.isFetching ? 'Đang phân tích…' : 'Phân tích báo cáo'}
        </button>
      </div>
      {query.isError && <p role="alert" className="text-sm text-amber-800">Chưa thể phân tích báo cáo. Vui lòng thử lại.</p>}
      {report && (
        <>
          <section className="rounded-xl border border-slate-200 p-4">
            <h3 className="font-semibold">Khung giờ đông khách</h3>
            <p className="mt-1 text-sm text-slate-600">{report.peakHoursSummary}</p>
            <div className="mt-3 overflow-x-auto">
              <ul aria-label="Số đơn đã thanh toán theo giờ" className="grid min-w-[48rem] grid-cols-[repeat(24,minmax(0,1fr))] gap-1">
                {report.hourlyTraffic.map(slot => (
                  <li key={slot.hour} className="text-center"
                    title={`${slot.label} · ${slot.paidOrders} đơn · ${formatCurrency(slot.netRevenue)}`}>
                    <div className="flex h-28 items-end">
                      <div className={`w-full rounded-t ${slot.isPeak ? 'bg-emerald-700' : 'bg-slate-300'}`}
                        style={{ height: `${slot.paidOrders / maxOrders * 100}%` }} />
                    </div>
                    <span className="text-[10px] text-slate-600">{slot.label}</span>
                    <span className="sr-only">{slot.paidOrders} đơn · {formatCurrency(slot.netRevenue)}{slot.isPeak ? ' · Cao điểm' : ''}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
          <p className="text-sm leading-6">{report.summary}</p>
          <div className="grid gap-4 text-sm sm:grid-cols-2">
            {[{ title: 'Điểm nổi bật', entries: report.highlights },
              { title: 'Đề xuất', entries: report.recommendations }].map(({ title, entries }) => (
              <section key={title}>
                <h3 className="font-semibold">{title}</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-600">
                  {entries.map((entry, index) => <li key={index}>{entry}</li>)}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
    </Panel>
  )
}
