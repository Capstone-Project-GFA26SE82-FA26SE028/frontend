import type { CashierBill, CashierTable } from './types'

export type JointBillInput = {
  primarySessionId: string
  tableSessionIds: string[]
  cashShiftId: string
  phoneNumber: string | null
  confirmLoyaltyCustomer: boolean
  voucherCode: string | null
}

export type JointBillPreview = {
  customerRef: string | null
  previewToken: string
  requiresCustomerConfirmation: boolean
  pendingOrderCount?: number
  items?: JointBillPreviewLine[]
  sessions: { tableSessionId: string; tables: CashierTable[]; totalAmount: number }[]
  bill: CashierBill
}

export type JointBillPreviewLine = {
  orderItemId: string
  tableSessionId: string
  unitPrice: number
  sourceTableCode: string | null
  item: CashierBill['items'][number]['item']
  quantity: number
  billableLineTotal: number | null
  isBillable: boolean
}

export type JointBill = {
  code?: string | null
  jointBillId: string | null
  billId: string | null
  checkoutId: string | null
  status: 'Preview' | 'PreviewChanged' | 'Preparing' | 'Prepared' | 'Printed' | 'Paid' | 'Cancelling' | 'Cancelled'
  preview: JointBillPreview
  canCreate?: boolean
  canPrint: boolean
  canPay: boolean
  canRecall: boolean
  canCancel: boolean
}
