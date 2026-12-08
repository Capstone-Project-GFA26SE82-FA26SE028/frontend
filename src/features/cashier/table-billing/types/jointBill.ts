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
  sessions: { tableSessionId: string; tables: CashierTable[]; totalAmount: number }[]
  bill: CashierBill
}

export type JointBill = {
  code?: string | null
  jointBillId: string | null
  billId: string | null
  checkoutId: string | null
  status: 'Preview' | 'PreviewChanged' | 'Preparing' | 'Prepared' | 'Printed' | 'Paid' | 'Cancelling' | 'Cancelled'
  preview: JointBillPreview
  canPrint: boolean
  canPay: boolean
  canRecall: boolean
  canCancel: boolean
}
