import axios from 'axios'
import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import {
  Pagination,
  PAGE_SIZE,
} from '../../../../components/Pagination/Pagination'
import { formatCurrency, formatCurrencyInput } from '../../../../utils/currency'
import {
  cashMovementError,
  createCashMovement,
  getCashLedger,
} from '../api/cashMovementApi'
import { cashMovementSchema } from '../schemas/cashMovementSchema'
import type { CashMovementInput } from '../types/types'

type Attempt = { input: CashMovementInput; key: string }

export function CashMovements({ shiftId }: { shiftId: string }) {
  const [page, setPage] = useState(1)
  const [type, setType] = useState<CashMovementInput['type']>('CashIn')
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [retry, setRetry] = useState<Attempt | null>(null)
  const sending = useRef(false)
  const client = useQueryClient()
  const ledgerKey = ['cashier', 'cash-ledger', shiftId]
  const ledger = useQuery({
    queryKey: [...ledgerKey, page],
    queryFn: ({ signal }) => getCashLedger(shiftId, page, PAGE_SIZE, signal),
  })
  const save = useMutation({
    mutationFn: ({ input, key }: Attempt) =>
      createCashMovement(shiftId, input, key),
    onSuccess: async () => {
      setRetry(null)
      setAmount('')
      setReason('')
      setPage(1)
      await client.invalidateQueries({ queryKey: ledgerKey })
      toast.success('Đã ghi nhận giao dịch.')
    },
    onError: (error, attempt) => {
      const status = axios.isAxiosError(error)
        ? error.response?.status
        : undefined
      setRetry(
        status && [400, 401, 403, 404, 422].includes(status) ? null : attempt,
      )
    },
    onSettled: () => {
      sending.current = false
    },
  })
  const form = cashMovementSchema.safeParse({ type, amount, reason })

  return (
    <section className="space-y-4 border-t border-slate-200 pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Thu/chi trong ca</h2>
        {ledger.data && (
          <p className="text-sm text-slate-600">
            Tiền mặt dự kiến{' '}
            <strong className="text-emerald-800">
              {formatCurrency(ledger.data.expectedCash)}
            </strong>
          </p>
        )}
      </div>
      <form
        className="space-y-3 rounded-xl bg-slate-50 p-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (sending.current) return
          const attempt =
            retry ??
            (form.success
              ? { input: form.data, key: crypto.randomUUID() }
              : null)
          if (!attempt) return
          sending.current = true
          save.mutate(attempt)
        }}
      >
        <fieldset
          disabled={save.isPending || !!retry}
          className="grid gap-3 sm:grid-cols-2"
        >
          <label className="text-sm font-medium">
            Loại giao dịch
            <select
              className="field mt-1 w-full"
              value={type}
              onChange={(event) =>
                setType(event.target.value === 'CashOut' ? 'CashOut' : 'CashIn')
              }
            >
              <option value="CashIn">Thu vào quầy</option>
              <option value="CashOut">Chi từ quầy</option>
            </select>
          </label>
          <label className="text-sm font-medium">
            Số tiền (VND)
            <input
              className="field mt-1 w-full"
              inputMode="numeric"
              value={formatCurrencyInput(amount)}
              onChange={(event) => {
                const digits = event.target.value.replace(/\./g, '')
                if (/^\d*$/.test(digits)) setAmount(digits)
              }}
              required
            />
          </label>
          <label className="text-sm font-medium sm:col-span-2">
            Lý do
            <input
              className="field mt-1 w-full"
              value={reason}
              maxLength={1000}
              onChange={(event) => setReason(event.target.value)}
              required
            />
          </label>
        </fieldset>
        {save.isError && (
          <p role="alert" className="text-sm text-rose-700">
            {cashMovementError(save.error)}
          </p>
        )}
        {retry && (
          <p className="text-sm text-amber-800">
            Chưa xác nhận được kết quả. Hãy thử lại giao dịch này để tránh ghi
            trùng.
          </p>
        )}
        {!retry && amount && reason && !form.success && (
          <p role="alert" className="text-sm text-rose-700">
            {form.error.issues[0]?.message}
          </p>
        )}
        <button
          type="submit"
          className="btn-primary"
          disabled={save.isPending || (!retry && !form.success)}
        >
          {save.isPending
            ? 'Đang ghi nhận…'
            : retry
              ? 'Thử lại giao dịch'
              : 'Ghi nhận'}
        </button>
      </form>
      <h3 className="font-semibold">Lịch sử tiền mặt</h3>
      {ledger.isPending && (
        <p role="status" className="text-sm">
          Đang tải lịch sử…
        </p>
      )}
      {ledger.isError && (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-rose-700">
            {cashMovementError(ledger.error)}
          </p>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => void ledger.refetch()}
          >
            Thử lại
          </button>
        </div>
      )}
      {ledger.data &&
        (ledger.data.movements.totalCount ? (
          <>
            <ul className="divide-y divide-slate-100">
              {ledger.data.movements.items.map((entry) => (
                <li
                  key={entry.cashMovementId}
                  className="flex justify-between gap-3 py-3 text-sm"
                >
                  <div className="min-w-0 break-words">
                    <p className="font-medium">
                      {entry.type === 'CashIn'
                        ? 'Thu vào quầy'
                        : entry.type === 'CashOut'
                          ? 'Chi từ quầy'
                          : entry.type === 'Sale'
                            ? 'Thanh toán hóa đơn'
                            : entry.type}
                    </p>
                    {entry.reason && (
                      <p className="text-slate-600">{entry.reason}</p>
                    )}
                    <p className="text-xs text-slate-500">
                      {new Date(entry.postedAt).toLocaleString('vi-VN')}
                    </p>
                  </div>
                  <span
                    className={
                      entry.signedAmount < 0
                        ? 'shrink-0 font-semibold text-rose-700'
                        : 'shrink-0 font-semibold text-emerald-800'
                    }
                  >
                    {formatCurrency(entry.signedAmount)}
                  </span>
                </li>
              ))}
            </ul>
            {ledger.data.movements.totalCount > PAGE_SIZE && (
              <Pagination
                total={ledger.data.movements.totalCount}
                page={page}
                onPage={setPage}
              />
            )}
          </>
        ) : (
          <p className="text-sm text-slate-500">Chưa có giao dịch trong ca.</p>
        ))}
    </section>
  )
}
