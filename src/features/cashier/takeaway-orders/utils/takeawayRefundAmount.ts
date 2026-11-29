import type { CashierTakeawayOrder } from '../types/types'

export function takeawayRefundAmount(order: CashierTakeawayOrder) {
  return order.items.reduce((total, item) => {
    const options = item.options.reduce((sum, option) => sum + option.extraPrice * option.quantity, 0)
    return total + item.quantity * (item.unitPriceSnapshot + options)
  }, 0)
}
