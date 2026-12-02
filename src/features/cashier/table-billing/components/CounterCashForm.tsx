import type { CashPaymentResult } from '../types/types'
import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { axiosClient } from '../../../../api/axiosClient'
import { formatCurrencyInput } from '../../../../utils/currency'
import { cashShiftError } from '../../shifts/api/cashShiftApi'
import { getCashHandoverError } from '../api/cashHandoverApi'
import { cashHandoverSchema } from '../schemas/cashHandoverSchema'
import { money } from '../utils/billingDisplay'

export function CounterCashForm({ billId, checkoutId, shiftId, totalAmount, onPaid }: {
  billId: string
  checkoutId: string
  shiftId: string
  totalAmount: number
  onPaid: (payment: CashPaymentResult) => void
}) {
  const [input, setInput] = useState('')
  const client = useQueryClient()
  const payment = useMutation({
    mutationFn: async (cashReceived: number) => {
      const storageKey = ['cashier', 'counter-cash', billId, checkoutId, shiftId, cashReceived].join(':')
      const key = sessionStorage.getItem(storageKey) ?? crypto.randomUUID()
      sessionStorage.setItem(storageKey, key)
      const { data } = await axiosClient.post<{
        isSuccess: boolean
        message?: string
        result: { status: string; amount: number; changeAmount: number }
      }>(
        '/bills/' + billId + '/payments/cash',
        { checkoutId, cashShiftId: shiftId, cashReceived },
        { headers: { 'Idempotency-Key': key }, timeout: 50_000 },
      )
      if (!data.isSuccess || data.result?.status !== 'Paid')
        throw new Error(data.message || 'Ch\u01b0a x\u00e1c nh\u1eadn \u0111\u01b0\u1ee3c thanh to\u00e1n.')
      return data.result
    },
    onSuccess: ({ amount, changeAmount }) => onPaid({ billId, amount, changeAmount }),
    onError: (error) => {
      if (getCashHandoverError(error)?.status === 'CashReturnRequired')
        toast.warning(cashShiftError(error), { autoClose: false })
    },
    onSettled: () => client.invalidateQueries({ queryKey: ['cashier'] }),
  })
  const amount = cashHandoverSchema.safeParse(input)
  const sufficient = amount.success && amount.data >= totalAmount
  const change = sufficient ? amount.data - totalAmount : 0

  return (
    <form className="space-y-3 p-5 sm:p-6" onSubmit={(event) => {
      event.preventDefault()
      if (sufficient && !payment.isPending && !payment.isSuccess) payment.mutate(amount.data)
    }}>
      <h3 className="font-semibold text-slate-800">Thu tiền trực tiếp tại quầy</h3>
      <label className="block text-sm font-medium text-slate-800">
        Tiền khách đưa
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          disabled={payment.isPending}
          className="field mt-1.5 w-full"
          value={formatCurrencyInput(input)}
          placeholder="Nhập số tiền (đ)"
          onChange={(event) => {
            const digits = event.target.value.replace(/\./g, '')
            if (/^\d*$/.test(digits)) setInput(digits)
          }}
        />
      </label>
      <div className="flex justify-between rounded-xl bg-slate-50 p-3 text-sm">
        <span>Tiền thừa trả khách</span>
        <strong className="text-emerald-800">{money.format(change)}</strong>
      </div>
      {input && !sufficient && <p className="text-sm text-rose-700">{amount.success ? 'Tiền khách đưa chưa đủ.' : amount.error.issues[0]?.message}</p>}
      {payment.isError && <p role="alert" className="text-sm text-rose-700">{cashShiftError(payment.error)}</p>}
      <button type="submit" className="btn-primary w-full" disabled={!sufficient || payment.isPending || payment.isSuccess}>
        {payment.isPending ? 'Đang xác nhận…' : 'Xác nhận thu tiền tại quầy'}
      </button>
    </form>
  )
}
