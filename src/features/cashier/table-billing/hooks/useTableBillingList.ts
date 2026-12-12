import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getBillingQueue, getOpenCounterTables, prepareCounterBill } from '../api/tableBillingApi'
import type { BillingEntry } from '../types/types'

export function useTableBillingList(restaurantId: string, cashShiftId: string, active: boolean) {
  const [sessionId, setSessionId] = useState<string>()
  const requestIds = useRef(new Map<string, string>())
  const client = useQueryClient()
  const queueKey = ['cashier', 'billing-queue', restaurantId, cashShiftId]
  const tables = useQuery({
    queryKey: ['cashier', 'open-counter-tables', restaurantId],
    queryFn: ({ signal }) => getOpenCounterTables(restaurantId, signal),
    enabled: active,
    retry: false,
  })
  const bills = useQuery({
    queryKey: [...queueKey, 'counter-tables'],
    enabled: active,
    retry: false,
    queryFn: async ({ signal }) => {
      const entries = new Map<string, BillingEntry>()
      for (let page = 1; ; page++) {
        const result = await getBillingQueue(restaurantId, 'incoming', {
          cashShiftId, page, pageSize: 100,
        }, signal)
        for (const entry of result.items) entries.set(entry.tableSessionId, entry)
        if (!result.items.length || page * result.pageSize >= result.totalCount) return entries
      }
    },
  })
  const selectedTables = sessionId ? tables.data?.get(sessionId) : undefined
  const selected = sessionId ? bills.data?.get(sessionId) ??
    [...(bills.data?.values() ?? [])].find((entry) => entry.tableSessionIds?.includes(sessionId)) : undefined
  const pendingEntry: BillingEntry | undefined = sessionId && selectedTables && bills.isSuccess ? {
    checkoutId: null,
    billId: null,
    tableSessionId: sessionId,
    billCode: null,
    totalAmount: null,
    tables: selectedTables,
    partySize: 0,
    openedAt: null,
    submittedAt: null,
    paidAt: null,
    status: 'Open',
  } : undefined

  const prepare = useMutation({
    mutationFn: (entry: BillingEntry) => {
      const id = requestIds.current.get(entry.tableSessionId) ?? crypto.randomUUID()
      requestIds.current.set(entry.tableSessionId, id)
      return prepareCounterBill(entry.tableSessionId, id)
    },
    onSuccess: async (_, entry) => {
      requestIds.current.delete(entry.tableSessionId)
      await client.invalidateQueries({ queryKey: queueKey })
      void client.invalidateQueries({ queryKey: ['cashier', 'billing-areas', restaurantId, cashShiftId] })
    },
  })

  function select(id?: string) {
    prepare.reset()
    setSessionId(id)
  }

  function clearSelection(id: string, previousBillId: string) {
    const current = client.getQueryData<Map<string, BillingEntry>>([...queueKey, 'counter-tables'])
    const replacement = [...(current?.values() ?? [])].some((entry) =>
      entry.billId && entry.billId !== previousBillId &&
      (entry.tableSessionId === id || entry.tableSessionIds?.includes(id)),
    )
    if (replacement) return
    setSessionId((current) => current === id ? undefined : current)
  }

  return { active, sessionId, select, clearSelection, tables, bills, selected: selected ?? pendingEntry, prepare }
}
