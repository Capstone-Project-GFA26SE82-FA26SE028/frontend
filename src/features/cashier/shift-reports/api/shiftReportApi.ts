import { axiosClient } from '../../../../api/axiosClient'
import type { ShiftReport } from '../types/types'

export async function getShiftReports(
  restaurantId: string,
  page: number,
  pageSize: number,
  signal: AbortSignal,
) {
  const { data } = await axiosClient.get<{
    isSuccess: boolean
    message?: string
    result: { items: ShiftReport[]; totalCount: number }
  }>('/shift-reports', { params: { restaurantId, page, pageSize }, signal })

  if (!data.isSuccess || !data.result)
    throw new Error(data.message || 'Không thể tải báo cáo ca.')

  return data.result
}
