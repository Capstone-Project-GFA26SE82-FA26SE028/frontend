export type CashMovementInput = {
  type: 'CashIn' | 'CashOut'
  amount: number
  reason: string
}

export type CashMovement = {
  cashMovementId: string
  type: string
  signedAmount: number
  reason: string | null
  postedAt: string
}

export type CashLedger = {
  expectedCash: number
  movements: { items: CashMovement[]; totalCount: number }
}

export type CashMovementShift = {
  cashShiftId: string
  cashierUserRef: string
}
