import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  applyBillTierDiscount,
  getBillLoyalty,
  redeemBillPoints,
  removeBillRedeemedPoints,
  removeBillTierDiscount,
} from '../api/billApi'
import type { CashierBill } from '../types/types'

export type BillLoyaltyAction =
  | { type: 'redeem'; points: number }
  | { type: 'removeRedeem' }
  | { type: 'applyTier' }
  | { type: 'removeTier' }

export function useBillLoyalty(
  billId: string,
  restaurantId: string,
  shiftId: string,
  customerRef: string | null,
) {
  const client = useQueryClient()
  const billKey = ['cashier', 'bill-details', billId]
  const loyaltyKey = ['cashier', 'bill-loyalty', billId, customerRef]

  const customer = useQuery({
    queryKey: loyaltyKey,
    queryFn: ({ signal }) => getBillLoyalty(billId, signal),
    enabled: !!customerRef,
    retry: false,
  })

  const mutation = useMutation({
    mutationFn: (action: BillLoyaltyAction): Promise<CashierBill> => {
      switch (action.type) {
        case 'redeem':
          return redeemBillPoints(billId, action.points)
        case 'removeRedeem':
          return removeBillRedeemedPoints(billId)
        case 'applyTier':
          return applyBillTierDiscount(billId)
        case 'removeTier':
          return removeBillTierDiscount(billId)
      }
    },
    retry: false,
    onSuccess: async (bill) => {
      await client.cancelQueries({ queryKey: billKey, exact: true })
      client.setQueryData(billKey, bill)
    },
    onSettled: () => Promise.all([
      client.invalidateQueries({ queryKey: billKey, exact: true }),
      client.invalidateQueries({ queryKey: ['cashier', 'bill-loyalty', billId] }),
      client.invalidateQueries({ queryKey: ['cashier', 'billing-queue', restaurantId, shiftId] }),
    ]),
  })

  return { customer, mutation }
}
