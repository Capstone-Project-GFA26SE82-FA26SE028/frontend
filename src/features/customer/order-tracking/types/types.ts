export type CustomerOrder = {
  orderId: string
  orderNumber: string
  tableSessionId: string
  channel: string
  source: string
  status: string
  version: string
  createdBy: string | null
  createdAt: string
  confirmedBy: string | null
  confirmedAt: string | null
  totalAmount: number
  items: OrderLine[]
}

export type OrderLine = {
  orderItemId: string
  itemId: string
  recipeVersionId: string | null
  nameSnapshot: string
  quantity: number
  cancelledQuantity?: number
  remainingQuantity?: number
  unitPriceSnapshot: number
  lineTotal: number
  note: string | null
  status: string
  options: {
    optionId: string
    name: string
    quantity: number
    extraPrice: number
  }[]
}

export type CustomerCancellationRequest = {
  cancellationRequestId: string
  tableSessionId: string
  orderId: string
  orderNumber: string
  orderItemId: string
  itemName: string
  quantity: number
  reason: string
  source: string
  status: 'Pending' | 'Approved' | 'Rejected' | string
  requestedAt: string
  decidedAt: string | null
  decisionReason: string | null
}

export type OrderResponse<T> = {
  isSuccess: boolean
  message?: string | null
  result: T
}
