import { SplitPaymentPanel } from './SplitPaymentPanel'
import { useRef, useState } from 'react'
import { CashPaymentSuccess } from './CashPaymentSuccess'
import type { CashPaymentResult } from '../types/types'
import { useSplitBill } from '../hooks/useSplitBill'
import type { JointBillInput, JointBillPreviewLine } from '../types/jointBill'
import { Modal } from '../../../../components/Modal/Modal'
import { cashShiftError } from '../../shifts/api/cashShiftApi'
import { money } from '../utils/billingDisplay'

export function SplitBillModal({ restaurantId, input, lines, onClose }: {
  restaurantId: string
  input: JointBillInput
  lines: JointBillPreviewLine[]
  onClose: () => void
}) {
  const [cashResult, setCashResult] = useState<(CashPaymentResult & { table: string }) | null>(null)
  const receipt = useRef<HTMLDivElement>(null)
  const {
    quote, draft, pending, choices, items,
    createBill, cancelBill, refresh, error,
  } = useSplitBill(restaurantId, input, lines)

  if (cashResult) return <CashPaymentSuccess payment={cashResult} onClose={onClose} />

  return (
    <Modal title="Tách hóa đơn" onClose={() => { if (!pending) onClose() }}>
      <div className="space-y-4 p-5">
        {quote.isFetching && !quote.data && <p role="status" className="text-sm text-slate-600">Đang cập nhật tạm tính…</p>}
        {quote.isError && <p role="alert" className="text-sm text-rose-700">{cashShiftError(quote.error)}</p>}
        {!draft && quote.isSuccess && choices.length === 0 && (
          <p className="text-sm text-slate-600">Chưa có món đủ điều kiện tách.</p>
        )}
        {draft && (
          <div ref={receipt} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 text-sm">
            <p className="inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">Chờ thanh toán</p>
            <table data-receipt className="w-full text-left [&_th]:border-b [&_th]:border-slate-200 [&_th]:pb-2 [&_th]:text-xs [&_th]:font-medium [&_th]:text-slate-500 [&_td]:py-2.5">
              <thead><tr><th>Tên món</th><th className="text-center">SL</th><th className="text-right">Thành tiền</th></tr></thead>
              <tbody>{draft.items.map(item => {
                const line = lines.find(row => row.orderItemId === item.orderItemRef)
                return <tr key={item.orderItemRef}>
                  <td>{line?.item.name ?? 'Món đã chọn'}</td>
                  <td className="text-center">{item.quantity}</td>
                  <td className="text-right">{line && money.format(line.unitPrice * item.quantity)}</td>
                </tr>
              })}</tbody>
            </table>
            <dl data-receipt className="space-y-1.5 border-t border-slate-200 pt-3 tabular-nums">
            <div className="flex justify-between border-t border-emerald-100 pt-2"><dt>Tạm tính</dt><dd>{money.format(draft.amount.subTotal)}</dd></div>
            {draft.amount.discountAmount > 0 && <div className="flex justify-between"><dt>Giảm giá</dt><dd>−{money.format(draft.amount.discountAmount)}</dd></div>}
            <div className="flex justify-between"><dt>VAT</dt><dd>{money.format(draft.amount.vatAmount)}</dd></div>
            <div className="flex justify-between"><dt>Phí dịch vụ</dt><dd>{money.format(draft.amount.serviceAmount)}</dd></div>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-emerald-50 px-3 py-2.5 font-semibold text-emerald-950 [&_dd]:text-xl"><dt>Khách cần trả</dt><dd>{money.format(draft.amount.totalAmount)}</dd></div>
            </dl>
            <SplitPaymentPanel receipt={receipt} table={lines[0]?.sourceTableCode} key={draft.collectionId} id={draft.collectionId} restaurantId={restaurantId}
              cashShiftId={input.cashShiftId} total={draft.amount.totalAmount} cancelling={pending}
              onCancel={() => cancelBill(draft.collectionId)} onPaid={(result) => {
                if (result) setCashResult(result)
                else onClose()
                void refresh()
              }} />
          </div>
        )}
        {!draft && input.voucherCode && <p className="text-sm text-amber-800">Gỡ voucher trước khi tách và áp lại trên phần còn lại.</p>}
        {!draft && <ul className="divide-y divide-slate-100">
          {choices.map(({ line, quantity, limit, changeQuantity }) => {
            const id = line.orderItemId
            return (
              <li key={id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium">{line.item.name}</p>
                  {line.item.options?.map(option => (
                    <p key={option.optionId} className="text-xs text-slate-600">{option.name} × {option.quantity}</p>
                  ))}
                  <p className="text-xs text-slate-600">{money.format(line.unitPrice)} / phần · Còn {limit} phần</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <button type="button" className="btn-secondary" aria-label={`Giảm ${line.item.name}`}
                    disabled={pending || quantity === 0} onClick={() => changeQuantity(-1)}>−</button>
                  <span aria-live="polite">{quantity}</span>
                  <button type="button" className="btn-secondary" aria-label={`Tăng ${line.item.name}`}
                    disabled={pending || quote.isFetching || quantity >= limit}
                    onClick={() => changeQuantity(1)}>+</button>
                </div>
              </li>
            )
          })}
        </ul>}
        {!draft && quote.data && (
          <dl aria-busy={quote.isFetching} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 text-sm tabular-nums">
            <div className="flex justify-between gap-3"><dt>Thu lần này</dt><dd>{money.format(quote.data.toCollect.totalAmount)}</dd></div>
            <div className="flex justify-between gap-3"><dt>Còn lại sau khi thu</dt><dd>{money.format(quote.data.remainingAfter.totalAmount)}</dd></div>
          </dl>
        )}
        {error && (
          <p role="alert" className="text-sm text-rose-700">{cashShiftError(error)}</p>
        )}
        {!draft && quote.data && items.length > 0 && quote.data.remainingAfter.subTotal <= 0 && (
          <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">Để thu toàn bộ bàn, hãy chọn Lập hóa đơn tại quầy.</p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="btn-secondary" disabled={pending} onClick={onClose}>Đóng</button>
          {!draft && (
            <button type="button" className="btn-primary"
              disabled={pending || Boolean(input.voucherCode) || quote.isPlaceholderData || quote.isFetching || !quote.isSuccess || !quote.data.previewToken || !items.length || quote.data.toCollect.totalAmount <= 0 || quote.data.remainingAfter.subTotal <= 0}
              onClick={createBill}>
              Lập hóa đơn tách
            </button>
          )}
        </div>
      </div>
    </Modal>
  )
}
