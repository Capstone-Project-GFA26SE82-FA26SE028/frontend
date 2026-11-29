export type ShiftReport = {
  shiftReportId: string
  expectedCash: number
  actualCash: number
  cashHandleOver: number
  difference: number
  remainingCash: number
  differenceReason: string | null
  closedAt: string
}
