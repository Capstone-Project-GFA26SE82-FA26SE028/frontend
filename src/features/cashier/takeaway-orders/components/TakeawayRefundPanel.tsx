import { useId, useState } from 'react'
import { cashShiftError } from '../../shifts/api/cashShiftApi'
import { useTakeawayRefund } from '../hooks/useTakeawayRefund'
import type { CashierTakeawayOrder } from '../types/types'

const receiptImageTypes = ['image/jpeg', 'image/png', 'image/webp']
const maxReceiptImageBytes = 2 * 1024 * 1024

export function TakeawayRefundPanel({ restaurantId, order, disabled }: {
  restaurantId: string
  order: CashierTakeawayOrder
  disabled: boolean
}) {
  const id = useId()
  const { account, verify } = useTakeawayRefund(restaurantId, order)
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState('')
  const canSubmit = !disabled && !verify.isPending && !!file
  const evidence = order.refundEvidence?.trim()

  if (order.paymentStatus === 'Refunded') {
    return (
      <div className="space-y-1 break-words text-sm text-emerald-800">
        <p className="font-semibold">Đã hoàn tiền</p>
        {order.refundReference && <p>Mã giao dịch {order.refundReference}</p>}
        {order.refundedAt && <p>{new Date(order.refundedAt).toLocaleString('vi-VN')}</p>}
        {evidence && URL.canParse(evidence) && new URL(evidence).protocol === 'https:' && (
          <a className="inline-block font-medium underline" href={evidence} target="_blank" rel="noreferrer">
            Xem ảnh biên lai
          </a>
        )}
      </div>
    )
  }

  if (account.isPending) return <p role="status" className="text-sm">Đang tải tài khoản nhận tiền…</p>
  if (account.isError) return (
    <div className="space-y-2 text-sm">
      <p role="alert" className="text-rose-700">{cashShiftError(account.error)}</p>
      <button type="button" className="btn-secondary" disabled={account.isFetching} onClick={() => void account.refetch()}>
        Thử lại
      </button>
    </div>
  )
  if (!account.data?.submitted) return <p className="text-sm text-amber-800">Đang chờ khách cung cấp tài khoản nhận hoàn tiền.</p>

  return (
    <div className="space-y-3">
      <dl className="space-y-1 rounded-lg border border-slate-200 bg-white p-3 text-sm break-words">
        <dt className="font-semibold text-slate-700">Tài khoản nhận tiền</dt>
        <dd>{account.data.accountHolder}</dd>
        <dd>{account.data.bankName} · {account.data.accountNumber}</dd>
      </dl>
      <form className="space-y-2" onSubmit={(event) => {
        event.preventDefault()
        if (canSubmit && file) verify.mutate(file)
      }}>
        <label className="block text-sm font-medium" htmlFor={id}>Ảnh biên lai hoàn tiền</label>
        <input
          id={id}
          type="file"
          accept={receiptImageTypes.join(',')}
          aria-describedby={`${id}-help`}
          aria-invalid={!!fileError}
          disabled={disabled || verify.isPending}
          className="field text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:font-medium file:text-emerald-800"
          onChange={(event) => {
            const selected = event.currentTarget.files?.[0]
            const valid = selected && receiptImageTypes.includes(selected.type)
              && selected.size > 0 && selected.size <= maxReceiptImageBytes
            setFile(valid ? selected : null)
            setFileError(selected && !valid ? 'Chọn ảnh JPEG, PNG hoặc WebP có dung lượng tối đa 2 MiB.' : '')
            if (!valid) event.currentTarget.value = ''
            verify.reset()
          }}
        />
        <p id={`${id}-help`} className="text-xs text-slate-500">JPEG, PNG hoặc WebP · tối đa 2 MiB</p>
        {fileError && <p role="alert" className="text-sm text-rose-700">{fileError}</p>}
        {verify.isError && <p role="alert" className="text-sm text-rose-700">{cashShiftError(verify.error)}</p>}
        <button type="submit" className="btn-primary w-full" disabled={!canSubmit}>
          {verify.isPending ? 'Đang ghi nhận…' : 'Xác nhận đã hoàn tiền'}
        </button>
      </form>
    </div>
  )
}
