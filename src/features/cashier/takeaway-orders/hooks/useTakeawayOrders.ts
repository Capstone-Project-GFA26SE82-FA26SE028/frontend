import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { acceptTakeawayOrder, collectTakeawayOrder, getTakeawayOrders } from '../api/takeawayOrdersApi'
import type { CashierTakeawayOrder, TakeawayQueueStatus } from '../types/types'

export function useTakeawayOrders(restaurantId: string, userId: string, status: TakeawayQueueStatus) {
  const queryClient = useQueryClient()
  const queryKey = ['cashier', 'takeaway-orders', restaurantId, userId]
  const orders = useQuery({
    queryKey: [...queryKey, status],
    queryFn: ({ signal }) => getTakeawayOrders(restaurantId, status, signal),
    enabled: !!restaurantId,
    retry: false,
    refetchInterval: 5000,
  })
  const accept = useMutation({
    mutationFn: (order: CashierTakeawayOrder) => acceptTakeawayOrder(restaurantId, order),
    onSuccess: () => toast.success('Đã xác nhận đơn và chuyển món xuống bếp.'),
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  })
  const collect = useMutation({
    mutationFn: ({ order, pickupCode }: { order: CashierTakeawayOrder; pickupCode: string }) =>
      collectTakeawayOrder(restaurantId, order, pickupCode),
    onSuccess: (_, { order }) => {
      queryClient.setQueryData<CashierTakeawayOrder[]>(
        [...queryKey, 'ReadyForPickup'],
        (current) => current?.filter((entry) => entry.orderId !== order.orderId),
      )
      toast.success('Đã xác nhận giao món cho khách.')
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  })
  return { orders, accept, collect }
}
