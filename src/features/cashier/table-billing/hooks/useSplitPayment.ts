import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import QRCode from 'qrcode'
import { toast } from 'react-toastify'
import { splitPayment } from '../api/jointBillApi'
import { useReceiptRestaurant } from './useReceiptRestaurant'
import { printReceipt } from '../utils/printReceipt'
import { money } from '../utils/billingDisplay'
import { realtimePollInterval } from '../../../../lib/realtimeStatus'

export type SplitPaymentPanelProps = {
  receipt: React.RefObject<HTMLDivElement | null>
  table?: string | null
  restaurantId: string
  id: string
  cashShiftId: string
  total: number
  cancelling: boolean
  onCancel: () => void
  onPaid: (cashResult?: { billId: string; amount: number; changeAmount: number; table: string }) => void
}

export function useSplitPayment({ receipt, table, restaurantId, id, cashShiftId, total, cancelling, onCancel, onPaid }: SplitPaymentPanelProps) {
  const client = useQueryClient()
  const restaurant = useReceiptRestaurant(restaurantId)
  const key = ['cashier', 'split-payment', restaurantId, id]
  const [printOpened, setPrintOpened] = useState(false)
  const presentedKey = `cashier:split-presented:${restaurantId}:${id}`
  const [presented, setPresented] = useState(() => sessionStorage.getItem(presentedKey) === 'true')
  const [cash, setCash] = useState('')
  const request = useRef({ operation: '', id: '' })
  const completed = useRef(false)
  const payment = useQuery({
    queryKey: key,
    queryFn: () => splitPayment(restaurantId, id),
    retry: false,
    refetchInterval: (query) =>
      query.state.data?.status === 'Draft'
        ? realtimePollInterval('staff', 5000)
        : false,
  })
  const active = payment.data?.attempts.find(a => !['Cancelled', 'Expired', 'Failed', 'Paid'].includes(a.status))
  const received = Number(cash)
  const pay = useMutation({
    mutationFn: async (action: 'payments/cash' | 'print') => {
      const cashReceived = action === 'payments/cash' ? received : undefined
      const operation = action + String(cashReceived)
      if (request.current.operation !== operation) request.current = { operation, id: crypto.randomUUID() }
      if (action === 'print') {
        if (!receipt.current || !payment.data) throw new Error('Chưa tải được phiếu.')
        const result = active ? payment.data : await splitPayment(restaurantId, id, 'payments/payos', { cashShiftId }, request.current.id)
        client.setQueryData(key, result)
        if (result.status === 'Paid') return result
        const attempt = result.attempts.find(entry => entry.status === 'Pending' && entry.qrCode)
        if (!attempt?.qrCode) throw new Error('Chưa nhận được VietQR. Vui lòng chờ hệ thống cập nhật rồi in lại.')
        const qrImage = await QRCode.toDataURL(attempt.qrCode, { width: 232, margin: 2 })
        await printReceipt(receipt.current, {
          restaurantName: restaurant.data || 'DineLink',
          metadata: [result.code, table && 'Bàn ' + table].filter(Boolean).join(' · '),
          method: 'Quét VietQR để chuyển khoản',
          qrImage,
        })
        setPrintOpened(true)
        return result
      }
      if (action === 'payments/cash') {
        if (!presented) throw new Error('Hãy in và giao phiếu cho khách trước.')
        if (active) {
          const verified = await splitPayment(restaurantId, id, 'payments/payos/cancel')
          client.setQueryData(key, verified)
          if (verified.status === 'Paid') return verified
          if (verified.attempts.some(entry => !['Cancelled', 'Expired', 'Failed'].includes(entry.status))) {
            throw new Error('PayOS chưa xác nhận hủy VietQR. Chưa thể thu tiền mặt.')
          }
        }
      }
      return splitPayment(restaurantId, id, action, { cashShiftId, cashReceived }, request.current.id)
    },
    onSuccess: async result => {
      request.current.operation = ''
      await client.cancelQueries({ queryKey: key })
      client.setQueryData(key, result)
    },
    onError: () => { void payment.refetch() },
  })
  useEffect(() => {
    if (payment.data?.status === 'Paid' && !completed.current) {
      completed.current = true
      sessionStorage.removeItem(presentedKey)
      const paid = payment.data.attempts.find(attempt => attempt.status === 'Paid')
      if (paid?.methodCode.toLowerCase() === 'cash') {
        onPaid({ billId: id, amount: total, changeAmount: paid.changeAmount ?? 0, table: table ?? '' })
        return
      }
      toast.success(`Đã thanh toán hóa đơn tách · ${money.format(total)}`)
      onPaid()
    }
  }, [payment.data, id, onPaid, presentedKey, table, total])

  const cancelSplit = useMutation({
    mutationFn: async () => {
      if (active) {
        const result = await splitPayment(restaurantId, id, 'payments/payos/cancel')
        client.setQueryData(key, result)
        if (result.status === 'Paid') return
        if (result.attempts.some(entry => !['Cancelled', 'Expired', 'Failed'].includes(entry.status))) {
          throw new Error('PayOS chưa xác nhận hủy VietQR.')
        }
      }
      onCancel()
    },
  })
  const busy = pay.isPending || cancelling || cancelSplit.isPending
  function confirmPresented() {
    sessionStorage.setItem(presentedKey, 'true')
    setPresented(true)
  }

  return {
    payment, pay, cash, setCash, received, busy, presented, printOpened,
    confirmPresented, cancelSplit,
  }
}
