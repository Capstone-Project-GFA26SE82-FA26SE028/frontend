export type CollectionMoney = {
  subTotal: number
  discountAmount: number
  vatAmount: number
  serviceAmount: number
  totalAmount: number
}

export type CollectionBillPreview = {
  billId: string
  billNumber: string
  amount: CollectionMoney
  remainingBefore: number
  remainingAfter: number
  status: string
}

export type CollectionPreview = {
  restaurantId: string
  cashShiftId: string
  payerBillId: string | null
  amount: CollectionMoney
  bills: CollectionBillInfo[]
}

export type CollectionBillInfo = CollectionBillPreview

export type CollectionAttempt = {
  attemptId: string
  methodCode: string
  status: string
  amount: number
  cashReceived: number | null
  changeAmount: number | null
  checkoutUrl: string | null
  qrCode: string | null
  reconciliationReason: string | null
}

export type PaymentCollection = {
  paymentCollectionId: string
  code: string
  status: string
  createdAt: string
  paidAt: string | null
  preview: CollectionPreview
  attempts: CollectionAttempt[]
}

export type SponsoredLineAllocation = {
  billLineId: string
  allocatedQuantity: number
}

export type BillPaymentCollectionsResponse = {
  collections: PaymentCollection[]
  allocations: SponsoredLineAllocation[]
}

export type ReturnableItem = {
  orderItemId: string
  name: string
  quantity: number
  unitPrice: number
  status?: string | null
  options?: { optionId: string; name: string; quantity: number; extraPrice?: number }[]
}
