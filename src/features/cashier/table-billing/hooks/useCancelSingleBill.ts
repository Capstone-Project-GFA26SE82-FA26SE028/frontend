import { useState } from 'react'
import { isAxiosError } from 'axios'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { cashShiftError } from '../../shifts/api/cashShiftApi'
import { cancelSingleBill } from '../api/billApi'
import type { BillingEntry } from '../types/types'

export type SingleBillCancellation = BillingEntry & { billId: string; checkoutId: string }

const errors: Record<string, string> = {
  AlreadyPaid: 'Hóa đơn đã nhận tiền. Không thể hủy lập.',
  PendingReconciliation: 'Giao dịch PayOS đang chờ đối soát. Chưa thể hủy hóa đơn.',
  PendingCashHandover: 'Có tiền mặt chờ bàn giao. Chưa thể hủy hóa đơn.',
  CollectionReserved: 'Hóa đơn đang thuộc phiếu thu chung hoặc trả hộ.',
  JointBillReserved: 'Hãy dùng thao tác hủy của hóa đơn chung.',
  BillNotPrepared: 'Chưa có hóa đơn được lập để hủy.',
  InvalidBillSnapshot: 'Hóa đơn không còn khớp với phiên bàn này.',
  ConcurrentChange: 'Hóa đơn vừa thay đổi. Vui lòng kiểm tra lại.',
}

function readPending(key: string): Record<string, SingleBillCancellation> {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? '{}') ?? {}
  } catch {
    return {}
  }
}

export function useCancelSingleBill(
  restaurantId: string,
  cashShiftId: string,
  onReleased: (entry: SingleBillCancellation, canPreview: boolean) => void,
) {
  const client = useQueryClient()
  const key = `cashier:cancel-bill:${restaurantId}:${cashShiftId}`
  const [pending, setPending] = useState(() => readPending(key))

  function track(entry: SingleBillCancellation, running: boolean) {
    setPending((current) => {
      const next = { ...current }
      if (running) next[entry.tableSessionId] = entry
      else delete next[entry.tableSessionId]
      return next
    })
    try {
      const saved = readPending(key)
      if (running) saved[entry.tableSessionId] = entry
      else delete saved[entry.tableSessionId]
      sessionStorage.setItem(key, JSON.stringify(saved))
    } catch {
      // Continue to track this cancellation in memory.
    }
  }

  const cancellation = useMutation({
    mutationFn: (entry: SingleBillCancellation) =>
      cancelSingleBill(restaurantId, entry.tableSessionId, entry.checkoutId),
    onMutate: (entry) => track(entry, true),
    onSuccess: async (result, entry) => {
      if (result.status !== 'Cancelled' || result.checkoutStatus !== 'Released' || !result.orderingReopened)
        return

      try {
        const qrKey = `cashier:payos:${entry.billId}:${entry.checkoutId}:${cashShiftId}`
        sessionStorage.removeItem(qrKey)
        sessionStorage.removeItem(qrKey + ':paymentId')
      } catch {
        // The backend has already verified and closed the old payment.
      }

      await client.invalidateQueries({ queryKey: ['cashier'] })
      onReleased(entry, result.canPreview)
      track(entry, false)
      toast.success('Đã hủy lập hóa đơn.')
    },
    onError: async (error, entry) => {
      const response = isAxiosError(error) ? error.response : undefined
      const status = response?.data?.result?.status
      if (status === 'CancellationPending' || !response || response.status >= 500) return
      await client.invalidateQueries({ queryKey: ['cashier'] })
      track(entry, false)
      toast.error((typeof status === 'string' && errors[status]) || cashShiftError(error))
    },
  })

  return { pending, cancellation }
}
