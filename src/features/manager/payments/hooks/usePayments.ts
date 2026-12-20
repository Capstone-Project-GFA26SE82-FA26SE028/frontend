import { useQuery } from '@tanstack/react-query'
import { useAppSelector } from '../../../../app/hooks'
import { getPayments } from '../api/paymentApi'
import { realtimePollInterval } from '../../../../lib/realtimeStatus'
import type { PaymentListParams } from '../types/payment'

export function usePayments(
  params: Omit<PaymentListParams, 'restaurantId'>,
  enabled = true,
) {
  const user = useAppSelector((state) => state.auth.session?.user)
  const restaurantId = user?.restaurantId || ''
  return useQuery({
    queryKey: [
      'manager-payments',
      user?.userId,
      restaurantId,
      params.page,
      params.pageSize,
      params.search || '',
      params.method || '',
      params.status || '',
      params.from || '',
      params.to || '',
    ],
    queryFn: ({ signal }) => getPayments({ ...params, restaurantId }, signal),
    enabled: enabled && Boolean(restaurantId),
    refetchInterval: () => realtimePollInterval('staff', 30000),
    refetchIntervalInBackground: false,
    retry: false,
  })
}
