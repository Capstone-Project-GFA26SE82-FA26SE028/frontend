export type TakeawayOrder = {
  orderId: string
  orderNumber: string
  status: string
  paymentStatus: string | null
  refundEvidence?: string | null
  cancellationReason?: string | null
  checkoutUrl: string | null
  pickupCode: string | null
  totalAmount: number
  items: {
    orderItemId: string
    nameSnapshot: string
    quantity: number
    lineTotal: number
    note: string | null
    options: { optionId: string; name: string; quantity: number }[]
  }[]
}

export type RefundAccountValues = {
  bankName: string
  accountNumber: string
  accountHolder: string
}

export type RefundAccount = RefundAccountValues & { submitted: boolean }

export type TakeawayOrderRequest = {
  cartId: string
  cartVersion: string
  pickupName: string
  pickupPhone: string
}
