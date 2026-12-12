import type { QueryClient } from '@tanstack/react-query'
import type { JointBillInput } from '../types/jointBill'

type BillingRealtimeEvent = {
  scope: string
  action?: string
  tableSessionId?: string | null
  tableSessionIds?: string[] | null
  jointBillId?: string | null
  billId?: string | null
}

export function createTableBillingRealtime(client: QueryClient, restaurantId: string) {
  const sessions = new Set<string>()
  const jointBills = new Set<string>()
  const bills = new Set<string>()
  const splitPayments = new Set<string>()
  const restaurant = restaurantId.toLowerCase()
  let timer: number | undefined

  function flush() {
    timer = undefined
    const changedSessions = new Set(sessions)
    const changedJointBills = new Set(jointBills)
    const changedBills = new Set(bills)
    const paidSplits = new Set(splitPayments)
    splitPayments.clear()
    sessions.clear()
    jointBills.clear()
    bills.clear()

    void client.invalidateQueries({
      predicate: ({ queryKey: [owner, feature, scope, detail, variant] }) => {
        if (owner !== 'cashier') return false
        if (feature === 'bill-details') return changedBills.has(String(scope).toLowerCase())
        if (String(scope).toLowerCase() !== restaurant) return false
        if (feature === 'billing-queue' || feature === 'billing-areas' || feature === 'open-counter-tables') {
          return true
        }
        if (feature === 'split-payment') return paidSplits.has(String(detail).toLowerCase())
        if (feature === 'joint-bill') return changedJointBills.has(String(detail).toLowerCase())
        if (feature === 'joint-bill-preview') {
          // Keep the open receipt mounted until its payment query handles Paid.
          if (variant === 'item-collection' && paidSplits.size > 0) return false
          const input = detail as JointBillInput | undefined
          return input?.tableSessionIds?.some((id) => changedSessions.has(id.toLowerCase())) ?? false
        }
        return false
      },
    })
  }

  return {
    handle(event: BillingRealtimeEvent) {
      const singleBillCancellation = event.scope === 'billing' &&
        (event.action === 'bill_cancelling' || event.action === 'bill_cancelled' || event.action === 'split_bill_paid')
      const sessionClosed = event.scope === 'tables' && event.action === 'table_session_closed'
      if (event.scope !== 'orders' && event.scope !== 'joint-bills' && !singleBillCancellation && !sessionClosed) return false
      for (const id of event.tableSessionIds ?? []) sessions.add(id.toLowerCase())
      if (event.tableSessionId) sessions.add(event.tableSessionId.toLowerCase())
      if (event.jointBillId) jointBills.add(event.jointBillId.toLowerCase())
      if (event.billId) {
        bills.add(event.billId.toLowerCase())
        if (event.action === 'split_bill_paid') splitPayments.add(event.billId.toLowerCase())
      }
      if (timer === undefined) timer = window.setTimeout(flush, 200)
      return true
    },
    dispose() {
      window.clearTimeout(timer)
    },
  }
}
