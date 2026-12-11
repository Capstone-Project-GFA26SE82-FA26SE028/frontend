export type OrderDelivery = {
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
  fulfillmentType?: string
  deliveryAddress?: string | null
  deliveryLatitude?: number | null
  deliveryLongitude?: number | null
  deliveryNote?: string | null
  deliveryFee?: number
  delivery?: OrderDelivery | null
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

export type TakeawayDeliveryQuoteRequest = {
  deliveryAddress: string
  deliveryLatitude: number
  deliveryLongitude: number
  serviceType?: string
}

export type TakeawayDeliveryQuote = {
  quotationId: string
  serviceType: string
  feeAmount: number
  currency: string
  expiresAt: string
  distanceMeters?: number | null
}

export type TakeawayOrderRequest = {
  cartId: string
  cartVersion: string
  pickupName: string
  pickupPhone: string
  fulfillmentType?: 'Pickup' | 'Delivery'
  deliveryAddress?: string
  deliveryLatitude?: number
  deliveryLongitude?: number
  deliveryNote?: string
  deliveryQuotationId?: string
}
