export type PaymentStatus = 'Paid' | 'Pending' | 'Failed' | 'Cancelled'
export type PaymentMethod = 'Cash' | 'BankTransfer'

export type ManagerPayment = {
  id: string
  billId: string | null
  billNumber: string | null
  restaurantId: string
  channel: 'DineIn' | 'Takeaway' | string
  tableLabel: string
  methodCode: PaymentMethod | string
  status: PaymentStatus | string
  rawStatus: string
  currency: string
  amount: number
  createdAt: string
  paidAt: string | null
  cashierUserRef: string | null
  cashierName: string | null
  shiftLabel: string | null
  reference: string | null
  cashReceived: number | null
  changeAmount: number | null
  note: string | null
}

export type PaymentListSummary = {
  totalPaidAmount: number
  paidCount: number
  cashPaidAmount: number
  bankTransferPaidAmount: number
  pendingAmount: number
  pendingCount: number
}

export type PaymentListPage = {
  items: ManagerPayment[]
  totalCount: number
  page: number
  pageSize: number
  summary: PaymentListSummary
}

export type PaymentListParams = {
  restaurantId: string
  page: number
  pageSize: number
  search?: string
  method?: string
  status?: string
  from?: string
  to?: string
}
