export type CashPaymentResult = {
  billId: string
  amount: number
  changeAmount: number
}

export type BillingTab = 'incoming' | 'paid'

export type CashHandover = {
  paymentId: string
  billId: string
  cashShiftId: string
  status: string
  amount: number
  cashReceived: number
  changeAmount: number
}

export type BillVoucherAdjustment = {
  billAdjustmentId: string
  voucherId: string | null
  type: string
  amount: number
  reason: string | null
}

export type CashierBill = {
  adjustments?: BillVoucherAdjustment[]
  status: string
  customerRef: string | null
  currency: string
  subTotal: number
  discountAmount: number
  vatAmount: number
  serviceAmount: number
  roundingAdjustment: number
  totalAmount: number
  amountPaid?: number
  remainingAmount?: number
  warnings: string[]
  items: {
    billLineId: string
    orderItemRef?: string | null
    tableSessionRef?: string | null
    sourceTableCode?: string | null
    comboGroupRef?: string | null
    item: {
      itemId?: string
      name: string
      status?: string
      options?: { optionId: string; name: string; quantity: number; extraPrice?: number }[]
    }
    quantity: number
    unitPriceSnapshot: number
    lineTotal: number
  }[]
}

export type CashierTable = {
  tableId: string
  tableCode: string
  areaId: string
  areaName: string
}

export type BillingEntry = {
  jointBillId?: string | null
  tableSessionIds?: string[]
  checkoutId: string | null
  billId: string | null
  tableSessionId: string
  billCode: string | null
  totalAmount: number | null
  tables: CashierTable[]
  partySize: number
  openedAt: string | null
  submittedAt: string | null
  paidAt: string | null
  status: string
}

export type BillingQueue = {
  items: BillingEntry[]
  totalCount: number
  page: number
  pageSize: number
  cashShiftId: string
  totalAmount: number | null
  knownTotalAmount: number
  unbilledCount: number
}

export type CashierVoucher = {
  voucherId: string
  normalizedVoucherCode: string
  discountType: string
  discountValue: number
  maximumDiscount: number | null
  usageLimit: number | null
  currentUsage: number
  startAt: string
  endAt: string | null
}
export type BillPayOsPayment = {
  paymentId: string
  billId: string
  amount: number
  paidAt: string | null
  status: string
  qrCode: string | null
  expiresAt: string | null
  isVerifiedZero: boolean
  linkDetailsAvailable: boolean
}

export type BillLoyaltyCustomer = {
  customerId: string
  normalizedPhone: string
  customerName: string
  loyaltyTierId: string
  loyaltyTierName: string
  loyaltyTierCode: string
  discountPercent: number
  availablePoints: number
  totalSpent: number
  moneyPerRedeemedPoint: number
}
