import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { useAppSelector } from '../../../../app/hooks'
import { getTakeawayRefundAccount, verifyTakeawayRefund } from '../api/takeawayRefundApi'
import type { CashierTakeawayOrder } from '../types/types'

export function useTakeawayRefund(restaurantId: string, order: CashierTakeawayOrder) {
  const userId = useAppSelector((state) => state.auth.session?.user.userId)
  const queryClient = useQueryClient()
  const queueKey = ['cashier', 'takeaway-orders', restaurantId, userId, 'Refunds']
  const account = useQuery({
    queryKey: ['cashier', 'takeaway-refund-account', restaurantId, userId, order.orderId],
    queryFn: ({ signal }) => getTakeawayRefundAccount(restaurantId, order.orderId, signal),
    enabled: !!restaurantId && !!userId && order.paymentStatus === 'RefundPending',
    retry: false,
    refetchInterval: (query) => query.state.data?.submitted ? false : 60000,
  })

  const verify = useMutation({
    mutationFn: (file: File) =>
      verifyTakeawayRefund(restaurantId, order.orderId, file),
    onSuccess: (updatedOrder) => {
      queryClient.setQueryData<CashierTakeawayOrder[]>(queueKey, (current) =>
        current?.map((entry) => entry.orderId === updatedOrder.orderId ? updatedOrder : entry),
      )
      toast.success('Đã ghi nhận hoàn tiền.')
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queueKey }),
  })

  return { account, verify }
}
