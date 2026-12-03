import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { acceptTakeawayOrder, collectTakeawayOrder, getTakeawayOrders, rejectTakeawayOrder } from '../api/takeawayOrdersApi'
import type { CashierTakeawayOrder, TakeawayQueueStatus } from '../types/types'

export function useTakeawayOrders(restaurantId: string, userId: string, status: TakeawayQueueStatus) {
  const queryClient = useQueryClient()
  const queryKey = ['cashier', 'takeaway-orders', restaurantId, userId]
  const orders = useQuery({
    queryKey: [...queryKey, status],
    queryFn: async ({ signal }) => {
      if (status !== 'Refunds') return getTakeawayOrders(restaurantId, status, signal)
      const [cancelled, rejected] = await Promise.all([
        getTakeawayOrders(restaurantId, 'Cancelled', signal),
        getTakeawayOrders(restaurantId, 'Rejected', signal),
      ])
      return [...cancelled, ...rejected]
        .filter((order) => order.paymentStatus === 'RefundPending' || order.paymentStatus === 'Refunded')
        .sort((a, b) =>
          Number(b.paymentStatus === 'RefundPending') - Number(a.paymentStatus === 'RefundPending') ||
          Date.parse(b.createdAt) - Date.parse(a.createdAt),
        )
    },
    enabled: !!restaurantId,
    retry: false,
    refetchInterval: 60000,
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
  const reject = useMutation({
    mutationFn: ({ order, reason }: { order: CashierTakeawayOrder; reason: string }) =>
      rejectTakeawayOrder(restaurantId, order, reason),
    onSuccess: (order) => {
      queryClient.setQueryData<CashierTakeawayOrder[]>(
        [...queryKey, 'PendingConfirmation'],
        (current) => order.status === 'PendingConfirmation'
          ? current?.map((entry) => entry.orderId === order.orderId ? order : entry)
          : current?.filter((entry) => entry.orderId !== order.orderId),
      )
      toast.success(order.status === 'Rejected' ? 'Đã từ chối đơn.' : 'Đã gửi yêu cầu từ chối đơn.')
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  })
  return { orders, accept, collect, reject }
}
