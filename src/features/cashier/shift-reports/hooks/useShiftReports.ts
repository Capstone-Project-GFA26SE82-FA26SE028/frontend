import { useQuery } from '@tanstack/react-query'
import { PAGE_SIZE } from '../../../../components/Pagination/Pagination'
import { getShiftReports } from '../api/shiftReportApi'

export function useShiftReports(restaurantId: string, userId: string, page: number) {
  return useQuery({
    queryKey: ['cashier', 'shift-reports', userId, restaurantId, page],
    queryFn: ({ signal }) =>
      getShiftReports(restaurantId, page, PAGE_SIZE, signal),
    retry: false,
  })
}
