import { useState } from 'react'
import { cashShiftError } from '../../shifts/api/cashShiftApi'
import { useSplitPayment, type SplitPaymentPanelProps } from '../hooks/useSplitPayment'
import { money } from '../utils/billingDisplay'

export function SplitPaymentPanel(props: SplitPaymentPanelProps) {
  const { total } = props
  const [showPrintHint, setShowPrintHint] = useState(false)
  const { payment, pay, cash, setCash, received, busy, presented, printOpened, confirmPresented, cancelSplit } = useSplitPayment(props)

  return (
    <div className="space-y-3 border-t border-slate-100 pt-3">
      {payment.data && <p className="text-xs text-slate-500">{payment.data.code}</p>}
      {payment.isPending && <p>Đang kiểm tra thanh toán…</p>}
      {(payment.error || pay.error) && <p role="alert" className="text-rose-700">{cashShiftError(payment.error ?? pay.error)}</p>}
      {payment.isError && <button className="btn-secondary" onClick={() => void payment.refetch()}>Kiểm tra lại</button>}
      {payment.data?.status === 'Draft' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button type="button" className="rounded-lg px-2 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50" disabled={busy}
              onClick={() => cancelSplit.mutate()}>Hủy phiếu tách</button>
            <button type="button" className={printOpened || presented ? 'btn-secondary' : 'btn-primary'}
              disabled={busy} onClick={() => pay.mutate('print')}>
              In phiếu
            </button>
          </div>
          {cancelSplit.error && <p role="alert" className="text-rose-700">{cashShiftError(cancelSplit.error)}</p>}
          {showPrintHint && !printOpened && !presented && (
            <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
              Hãy bấm In phiếu trước, sau đó giao phiếu cho khách.
            </p>
          )}
          {presented ? (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <label className="block text-sm font-medium text-slate-700">Tiền khách đưa
                <input className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-right text-base tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600" inputMode="numeric"
                  placeholder="0 ₫" value={cash ? new Intl.NumberFormat('vi-VN').format(received) : ''} onChange={e => setCash(e.target.value.replace(/[^0-9]/g, ''))} />
              </label>
              {received >= total && (
                <p className="flex justify-between gap-2 text-sm">
                  <span>Tiền thừa trả khách</span>
                  <strong className="tabular-nums">{money.format(received - total)}</strong>
                </p>
              )}
              <button type="button" className="btn-primary w-full" disabled={busy || received < total || !Number.isSafeInteger(received)}
                onClick={() => pay.mutate('payments/cash')}>Xác nhận nhận tiền mặt</button>
            </div>
          ) : (
            <button type="button" className="btn-secondary w-full" disabled={busy}
              onClick={() => {
                if (!printOpened) {
                  setShowPrintHint(true)
                  return
                }
                confirmPresented()
              }}>
              Xác nhận đã giao phiếu
            </button>
          )}
        </>
      )}
      {payment.data?.status === 'Cancelled' && <p>Phiếu đã hủy.</p>}
    </div>
  )
}
