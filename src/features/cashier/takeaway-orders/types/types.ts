export type TakeawayQueueStatus = 'PendingConfirmation' | 'InProgress' | 'ReadyForPickup' | 'Refunds'

export type CashierOrderDelivery = {
  provider: string
  quotationId?: string | null
  externalOrderId?: string | null
  serviceType: string
  status: string
  feeAmount: number
  currency: string
  shareLink?: string | null
  driverId?: string | null
  driverName?: string | null
  driverPhone?: string | null
  driverPlate?: string | null
  lastError?: string | null
  updatedAt?: string | null
}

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
  fulfillmentType?: string
  deliveryAddress?: string | null
  deliveryLatitude?: number | null
  deliveryLongitude?: number | null
  deliveryNote?: string | null
  deliveryFee?: number
  delivery?: CashierOrderDelivery | null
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
