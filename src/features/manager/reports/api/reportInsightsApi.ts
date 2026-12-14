import { axiosClient } from '../../../../api/axiosClient'

export type ReportInsightsFilters = {
  from: string
  to: string
  channel: string
  methodCode: string
  shift: string
}

type ReportInsights = {
  summary: string
  peakHoursSummary: string
  highlights: string[]
  recommendations: string[]
  hourlyTraffic: {
    hour: number
    label: string
    paidOrders: number
    netRevenue: number
    isPeak: boolean
  }[]
}

export async function getReportInsights(restaurantId: string, filters: ReportInsightsFilters, signal: AbortSignal) {
  const { from, to, channel, methodCode, shift } = filters
  const { data } = await axiosClient.post<{ isSuccess: boolean; result?: ReportInsights }>(
    `/ai/restaurants/${restaurantId}/reports/insights`,
    { from, to, channel, methodCode, shift },
    { signal, timeout: 100_000 },
  )
  if (!data.isSuccess || !Array.isArray(data.result?.hourlyTraffic)) throw new Error('Chưa thể phân tích báo cáo.')
  return data.result
}
