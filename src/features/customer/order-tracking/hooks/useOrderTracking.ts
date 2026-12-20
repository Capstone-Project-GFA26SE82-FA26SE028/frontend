import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { useAppSelector } from '../../../../app/hooks'
import { realtimePollInterval } from '../../../../lib/realtimeStatus'
import {
  getCustomerCancellationRequests,
  getCustomerOrders,
  requestCustomerItemCancellation,
} from '../api/orderTrackingApi'

export function useOrderTracking(enabled = true) {
  const table = useAppSelector((state) => state.customerSession.table)
  const sessionId = table?.tableSessionId
  const query = useInfiniteQuery({
    queryKey: ['customer-orders', sessionId],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      getCustomerOrders(sessionId!, pageParam, signal),
    getNextPageParam: (last, _pages, lastPage) =>
      last.length === 20 ? lastPage + 1 : undefined,
    enabled: !!sessionId && enabled,
    retry: false,
    refetchInterval: (current) =>
      current.state.error ? false : realtimePollInterval('tableSession', 60000),
    refetchOnWindowFocus: true,
  })
  const orders = [
    ...new Map(
      query.data?.pages.flat().map((order) => [order.orderId, order]),
    ).values(),
  ].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
  return { table, orders, query }
}

export function useCustomerCancellationRequests(enabled = true) {
  const sessionId = useAppSelector(
    (state) => state.customerSession.table?.tableSessionId,
  )
  return useQuery({
    queryKey: ['customer-cancellation-requests', sessionId],
    queryFn: ({ signal }) => getCustomerCancellationRequests(sessionId!, signal),
    enabled: !!sessionId && enabled,
    retry: false,
    refetchInterval: (current) =>
      current.state.error ? false : realtimePollInterval('tableSession', 60000),
    refetchOnWindowFocus: true,
  })
}

export function useRequestItemCancellation() {
  const queryClient = useQueryClient()
  const sessionId = useAppSelector(
    (state) => state.customerSession.table?.tableSessionId,
  )
  return useMutation({
    mutationFn: ({
      orderItemId,
      quantity,
      reason,
      key,
    }: {
      orderItemId: string
      quantity: number
      reason: string
      key: string
    }) => {
      if (!sessionId) {
        return Promise.reject(
          new Error('Phiên bàn không hợp lệ. Vui lòng quét lại mã QR.'),
        )
      }
      return requestCustomerItemCancellation(
        sessionId,
        { orderItemId, quantity, reason },
        key,
      )
    },
    onSettled: async () => {
      if (!sessionId) return
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['customer-orders', sessionId],
        }),
        queryClient.invalidateQueries({
          queryKey: ['customer-cancellation-requests', sessionId],
        }),
      ])
    },
  })
}
