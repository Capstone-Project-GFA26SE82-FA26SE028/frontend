import { useState } from 'react'
import { Modal } from '../../../../components/Modal/Modal'
import type { BillItemReturn, JointBillPreviewLine } from '../types/jointBill'
import { money } from '../utils/billingDisplay'

const reasons = ['Đồ uống chưa khui', 'Khách trả hàng còn nguyên', 'Trả món khi tính tiền']

export function ReturnItemsModal({ items, returns, table, onApply, onClose }: {
  items: JointBillPreviewLine[]
  returns: BillItemReturn[]
  table: string
  onApply: (returns: BillItemReturn[]) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState(returns)
  const savedReasons = new Set(returns.map((item) => item.reason))
  const [reason, setReason] = useState<string>()
  const displayedReason = reason ?? (savedReasons.size === 1 ? returns[0].reason : '')
  const selected = items.flatMap((line) => {
    const selection = draft.find((item) => item.orderItemId === line.orderItemId)
    return selection ? [{ line, selection }] : []
  })
  const totalQuantity = selected.reduce((total, { selection }) => total + selection.quantity, 0)
  const estimatedDiscount = selected.reduce((total, { line, selection }) => total + line.unitPrice * selection.quantity, 0)
  const exceedsAvailable = selected.some(({ line, selection }) => selection.quantity > (line.maxReturnQuantity ?? 0))

  function update(orderItemId: string, quantity: number) {
    setDraft((current) => [
      ...current.filter((line) => line.orderItemId !== orderItemId),
      ...(quantity > 0 ? [{
        orderItemId, quantity, kind: 'Unused' as const,
        reason: current.find((line) => line.orderItemId === orderItemId)?.reason ?? displayedReason,
      }] : []),
    ])
  }

  return (
    <Modal title="Điều chỉnh món" subtitle={table} onClose={onClose}>
      <form className="space-y-4 p-4 sm:p-5" onSubmit={(event) => {
        event.preventDefault()
        if (!exceedsAvailable) onApply(selected.map(({ selection }) => ({
          ...selection,
          reason: reason?.trim() ?? selection.reason,
        })))
      }}>
        <div className="max-h-72 space-y-2 overflow-y-auto" aria-label="Món có thể trả">
          {items.map((line) => {
            const quantity = draft.find((item) => item.orderItemId === line.orderItemId)?.quantity ?? 0
            return (
              <div key={line.orderItemId} className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-sm ${quantity > 0 ? 'border-emerald-300 bg-emerald-50/70' : 'border-slate-200'}`}>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-800">{line.item.name}</p>
                  {!!line.item.options?.length && (
                    <p className="text-xs text-slate-500">{line.item.options.map((option) => `${option.name} × ${option.quantity}`).join(', ')}</p>
                  )}
                  <p className="text-xs text-slate-600">
                    {line.sourceTableCode && `Bàn ${line.sourceTableCode} · `}Đơn giá {money.format(line.unitPrice)} · Có thể trả {line.maxReturnQuantity}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button type="button" aria-label={`Giảm số lượng trả ${line.item.name}`}
                    className="grid size-9 place-items-center rounded-lg border border-slate-200 bg-white font-semibold disabled:opacity-40"
                    disabled={quantity === 0} onClick={() => update(line.orderItemId, quantity - 1)}>−</button>
                  <output className="min-w-6 text-center font-semibold tabular-nums" aria-label={`Số lượng trả ${line.item.name}`}>{quantity}</output>
                  <button type="button" aria-label={`Tăng số lượng trả ${line.item.name}`}
                    className="grid size-9 place-items-center rounded-lg border border-slate-200 bg-white font-semibold disabled:opacity-40"
                    disabled={quantity >= (line.maxReturnQuantity ?? 0)} onClick={() => update(line.orderItemId, quantity + 1)}>+</button>
                </div>
              </div>
            )
          })}
        </div>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-slate-800">Lý do trả lại</legend>
          <div className="flex flex-wrap gap-2">
            {reasons.map((option) => (
              <button key={option} type="button" aria-pressed={displayedReason === option} onClick={() => setReason(option)}
                className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 aria-pressed:border-emerald-500 aria-pressed:bg-emerald-50 aria-pressed:text-emerald-800">
                {option}
              </button>
            ))}
          </div>
          <input aria-label="Lý do trả lại" className="field w-full" maxLength={1000}
            placeholder="Nhập lý do (tùy chọn)" value={displayedReason} onChange={(event) => setReason(event.target.value)} />
        </fieldset>
        <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 text-sm tabular-nums">
          <span>Trả lại <strong>{totalQuantity}</strong> phần · Tạm giảm tiền món</span>
          <strong className="shrink-0 text-emerald-800">{money.format(estimatedDiscount > 0 ? -estimatedDiscount : 0)}</strong>
        </div>
        <p className="text-xs text-slate-500">Chỉ chọn món còn nguyên đã nhận lại. Lượt trả được ghi nhận khi lập hóa đơn.</p>
        {exceedsAvailable && <p role="alert" className="text-sm text-rose-700">Số lượng có thể trả đã thay đổi. Giảm số lượng trả trước khi tiếp tục.</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <button className="btn-secondary" type="button" onClick={onClose}>Đóng</button>
          <button className="btn-primary" type="submit" disabled={exceedsAvailable}>Xác nhận trả món</button>
        </div>
      </form>
    </Modal>
  )
}
