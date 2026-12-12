import type { CashierBill, CashierTable } from './types'

export type BillItemReturn = {
  orderItemId: string
  quantity: number
  kind: 'Unused'
  reason: string
}

export type JointBillInput = {
  primarySessionId: string
  tableSessionIds: string[]
  cashShiftId: string
  phoneNumber: string | null
  confirmLoyaltyCustomer: boolean
  voucherCode: string | null
  returns?: BillItemReturn[]
}

export type JointBillPreview = {
  customerRef: string | null
  previewToken: string
  requiresCustomerConfirmation: boolean
  pendingOrderCount?: number
  items?: JointBillPreviewLine[]
  sessions: { tableSessionId: string; tables: CashierTable[]; totalAmount: number }[]
  bill: CashierBill
  itemCollection?: SessionItemCollectionQuote
}

export type JointBillPreviewLine = {
  orderItemId: string
  tableSessionId: string
  unitPrice: number
  sourceTableCode: string | null
  item: CashierBill['items'][number]['item']
  quantity: number
  returnedQuantity?: number
  billableQuantity?: number
  maxReturnQuantity?: number
  billableLineTotal: number | null
  isBillable: boolean
}

export type JointBill = {
  itemCollectionDraft?: SessionItemCollectionDraft | null
  code?: string | null
  jointBillId: string | null
  billId: string | null
  checkoutId: string | null
  status: 'Preview' | 'PreviewChanged' | 'Preparing' | 'Prepared' | 'Printed' | 'Paid' | 'Cancelling' | 'Cancelled'
  preview: JointBillPreview
  canCreate?: boolean
  canEditReturns?: boolean
  returnStatus?: 'None' | 'Draft' | 'Pending' | 'Committed' | 'ReversalPending' | 'Voided'
  canPrint: boolean
  canPay: boolean
  canRecall: boolean
  canCancel: boolean
}

type ItemCollectionAmount = {
  subTotal: number
  discountAmount: number
  vatAmount: number
  serviceAmount: number
  totalAmount: number
}

export type SessionItemCollectionQuote = {
  previewToken: string
  activeDraft?: SessionItemCollectionDraft | null
  toCollect: ItemCollectionAmount
  remainingAfter: ItemCollectionAmount
  items: {
    orderItemRef: string
    quantity: number
    paidQuantity: number
    reservedQuantity: number
    remainingQuantity: number
    availableQuantity: number
  }[]
}

export type SessionItemCollectionDraft = {
  collectionId: string
  status: 'Draft' | 'Paid' | 'Cancelled'
  amount: ItemCollectionAmount
  items: { orderItemRef: string; quantity: number }[]
}
