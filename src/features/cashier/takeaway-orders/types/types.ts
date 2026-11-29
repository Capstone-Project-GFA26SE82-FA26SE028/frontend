export type TakeawayQueueStatus = 'PendingConfirmation' | 'ReadyForPickup' | 'Refunds'

export type CashierTakeawayOrder = {
  orderId: string
  orderNumber: string
  status: string
  paymentStatus: string | null
  cancellationReason: string | null
  refundReference: string | null
  refundEvidence?: string | null
  refundedAt: string | null
  version: string
  cancellationRequested: boolean
  pickupName: string | null
  pickupPhone: string | null
  createdAt: string
  totalAmount: number
  items: {
    orderItemId: string
    nameSnapshot: string
    quantity: number
    unitPriceSnapshot: number
    lineTotal: number
    note: string | null
    options: { optionId: string; name: string; quantity: number; extraPrice: number }[]
  }[]
}

export type TakeawayRefundAccount = {
  submitted: boolean
  bankName: string
  accountNumber: string
  accountHolder: string
}
