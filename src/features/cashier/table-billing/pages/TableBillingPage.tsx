import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { cashShiftError } from '../../shifts/api/cashShiftApi'
import { useCashShift } from '../../shifts/hooks/useCashShift'
import { useTableBillingList } from '../hooks/useTableBillingList'
import { useTableBilling } from '../hooks/useTableBilling'
import { BillingTableList } from '../components/BillingTableList'
import { BillingDetails } from '../components/BillingDetails'
import { usePrepareBill } from '../hooks/usePrepareBill'
import { entryKey, tableName } from '../utils/billingDisplay'
import { CashPaymentSuccess } from '../components/CashPaymentSuccess'
import type { CashPaymentResult } from '../types/types'
import { usePayOsPaymentStatus } from '../hooks/usePayOsPaymentStatus'


export function TableBillingPage() {
  const { user, restaurantId, workspace } = useCashShift()
  const shift = workspace.data?.shift
  if (restaurantId && workspace.isPending)
    return <p role="status">Đang kiểm tra ca…</p>
  if (workspace.isError) {
    return (
      <div className="space-y-3">
        <p role="alert">{cashShiftError(workspace.error)}</p>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => void workspace.refetch()}
        >
          Thử lại
        </button>
      </div>
    )
  }
  if (
    !restaurantId ||
    shift?.status !== 'Active' ||
    shift.cashierUserRef.toLowerCase() !== user.userId.toLowerCase()
  ) {
    return (
      <section className="space-y-4 rounded-2xl bg-white p-6">
        <h1 className="text-xl font-semibold">Bàn & hóa đơn</h1>
        <p>Cần có ca đang mở của bạn để xem hóa đơn tại quầy.</p>
        <Link to="/cashier" className="btn-primary">
          Về ca làm việc
        </Link>
      </section>
    )
  }
  return (
    <BillingDesk
      key={shift.cashShiftId}
      restaurantId={restaurantId}
      cashShiftId={shift.cashShiftId}
      cashRegisterId={shift.cashRegisterId}
    />
  )
}

function BillingDesk({
  restaurantId,
  cashShiftId,
  cashRegisterId,
}: {
  restaurantId: string
  cashShiftId: string
  cashRegisterId: string
}) {
  const [cashResult, setCashResult] = useState<(CashPaymentResult & { table: string }) | null>(null)
  const model = useTableBilling(restaurantId, cashShiftId)
  const watchPayment = usePayOsPaymentStatus(restaurantId, cashShiftId)
  const prepare = usePrepareBill(restaurantId, cashShiftId, (entry, billId) => {
    model.setSelectedKey((current) =>
      current === entryKey(entry) ? billId : current,
    )
  })
  const counter = useTableBillingList(restaurantId, cashShiftId, model.tab === 'incoming')
  const selected = counter.active ? counter.selected : model.selected
  const searchInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if (
        event.key !== 'F2' ||
        event.defaultPrevented ||
        document.querySelector('dialog[open]')
      )
        return
      event.preventDefault()
      searchInput.current?.focus()
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [searchInput])

  return (
    <div className="flex w-full min-h-0 min-w-0 flex-col gap-3 self-stretch">
      {cashResult && (
        <CashPaymentSuccess payment={cashResult} onClose={() => setCashResult(null)} />
      )}
      <div className="grid min-h-0 flex-1 content-start gap-3 lg:grid-rows-[minmax(0,1fr)] lg:content-stretch lg:grid-cols-[minmax(0,1fr)_420px] 2xl:grid-cols-[minmax(0,1fr)_480px]">
        <BillingTableList counter={counter} model={model} searchInput={searchInput} />
        <BillingDetails
          key={selected?.tableSessionId ?? selected?.billId ?? 'no-selection'}
          selected={selected}
          tab={counter.active ? 'incoming' : model.tab}
          counter={counter.active ? counter : undefined}
          prepare={prepare}
          cashShiftId={cashShiftId}
          cashRegisterId={cashRegisterId}
          restaurantId={restaurantId}
          onWatchPayOsPayment={watchPayment}
          onPaid={(payment) => {
            setCashResult({ ...payment, table: selected ? tableName(selected) : '' })
            if (counter.active) counter.select()
            model.setSelectedKey((current) => current === payment.billId ? null : current)
          }}
        />
      </div>
    </div>
  )
}
