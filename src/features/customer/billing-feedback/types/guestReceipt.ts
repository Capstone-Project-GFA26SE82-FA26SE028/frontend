export type GuestReceipt = {
  restaurantId?: string
  billNumber: string
  subTotal: number
  discountAmount: number
  vatAmount: number
  serviceAmount: number
  amountPaid: number
  paymentMethods: string[]
  paymentMethod: string
  paidAt: string
  items: {
    billLineId: string
    orderRef: string
    itemId?: string
    name: string
    quantity: number
    unitPrice: number
    lineTotal: number
    options: { optionId: string; name: string; quantity: number; extraPrice?: number }[]
  }[]
  orders: {
    orderRef: string
    hasFeedback: boolean
  }[]
}
