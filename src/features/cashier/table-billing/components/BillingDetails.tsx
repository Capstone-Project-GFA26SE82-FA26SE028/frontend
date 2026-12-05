import type { CashPaymentResult } from '../types/types'
import { useRef } from 'react'
import { toast } from 'react-toastify'
import { useQuery } from '@tanstack/react-query'
import { getOnlineRestaurants } from '../../../customer/restaurants/api/restaurantApi'
import { cashShiftError } from '../../shifts/api/cashShiftApi'
import { getCashierBill } from '../api/billApi'
import type { BillingEntry, BillingTab } from '../types/types'
import { STATUS_NAMES, tableName } from '../utils/billingDisplay'
import { LoyaltyPhoneForm } from './LoyaltyPhoneForm'
import { BillVoucherForm } from './BillVoucherForm'
import { BillSummary } from './BillSummary'
import { RecallBillButton } from './RecallBillButton'
import { PrintPaymentSlip } from './PrintPaymentSlip'
import { CashHandoverModal } from './CashHandoverModal'
import { printReceipt } from '../utils/printReceipt'
import { CashHandoverPanel } from './CashHandoverPanel'
import type { useTableBillingList } from '../hooks/useTableBillingList'
import type { usePrepareBill } from '../hooks/usePrepareBill'

export function BillingDetails({
  selected,
  tab,
  prepare,
  counter,
  cashShiftId,
  cashRegisterId,
  restaurantId,
  onPaid,
  onWatchPayOsPayment,
}: {
  selected: BillingEntry | undefined
  tab: BillingTab
  counter?: ReturnType<typeof useTableBillingList>
  prepare: ReturnType<typeof usePrepareBill>
  cashShiftId: string
  cashRegisterId: string
  restaurantId: string
  onPaid: (payment: CashPaymentResult) => void
  onWatchPayOsPayment: (paymentId: string, table: string) => void
}) {
  const detailsRef = useRef<HTMLElement>(null)
  const billId = selected?.billId
  const checkoutId = selected?.checkoutId
  const canPrepare =
    tab === 'incoming' && selected?.status === 'Submitted' && !!checkoutId
  const bill = useQuery({
    queryKey: ['cashier', 'bill-details', billId],
    queryFn: ({ signal }) => getCashierBill(billId!, signal),
    enabled: !!billId,
    retry: false,
  })
  const restaurant = useQuery({
    queryKey: ['cashier', 'receipt-restaurant', restaurantId],
    enabled: !!billId,
    staleTime: 60_000,
    retry: false,
    queryFn: async ({ signal }) => {
      for (let page = 1; ; page++) {
        const result = await getOnlineRestaurants(page, 100, signal)
        const match = result.items.find((entry) => entry.restaurantId === restaurantId)
        if (match) return match.restaurantName
        if (!result.items.length || page * result.pageSize >= result.totalCount) return null
      }
    },
  })
  const recordedAt = tab === 'paid' ? selected?.paidAt : selected?.submittedAt
  const metadata = selected
    ? [
        ...new Set(selected.tables.map((table) => table.areaName)),
        selected.billCode,
        recordedAt &&
          new Date(recordedAt).toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
          }),
      ]
        .filter(Boolean)
        .join(' · ')
    : ''

  async function printBill(method?: string, qrImage?: string) {
    if (!selected || !detailsRef.current) return
    const table = selected.tables.some((item) => item.tableCode)
      ? `Bàn ${tableName(selected)}`
      : null
    const receiptMetadata = [selected.billCode, table].filter(Boolean).join(' · ')
    await printReceipt(detailsRef.current, {
      restaurantName: restaurant.data || 'DineLink',
      metadata: receiptMetadata,
      method,
      qrImage,
    })
  }

  return (
    <section ref={detailsRef} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white lg:overflow-y-auto lg:overscroll-contain">
      <header className="flex items-start justify-between gap-2 border-b border-slate-100 px-4 py-2.5">
        <div className="min-w-0 flex-1">
          <h2 className="break-words text-lg font-bold">
            {selected && selected.tables.some((table) => table.tableCode) && 'Bàn '}
            {selected ? tableName(selected) : 'Hóa đơn'}
          </h2>
          {metadata && (
            <p
              className="mt-1 truncate text-xs text-slate-500"
              title={metadata}
            >
              {metadata}
            </p>
          )}
        </div>
        {selected && (
          <span
            className={`mt-0.5 inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold ${tab === 'paid' ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}
          >
            <span
              aria-hidden="true"
              className="size-1.5 shrink-0 rounded-full bg-current"
            />
            {tab === 'incoming' && selected.billId
              ? (selected.status === 'Prepared' ? 'Chờ giao phiếu' : 'Chờ thanh toán')
              : (STATUS_NAMES[selected.status] ?? selected.status)}
          </span>
        )}
      </header>
      {counter?.sessionId && counter.bills.isError ? (
        <div className="space-y-3 p-5">
          <p role="alert" className="text-sm text-rose-700">{cashShiftError(counter.bills.error)}</p>
          <button type="button" className="btn-secondary" onClick={() => void counter.bills.refetch()}>Thử lại</button>
        </div>
      ) : counter?.sessionId && counter.bills.isPending ? (
        <p role="status" className="p-5 text-sm text-slate-500">Đang kiểm tra hóa đơn…</p>
      ) : !selected ? (
        <p className="p-5 text-sm text-slate-500">
          Chọn thẻ bàn để xem hóa đơn.
        </p>
      ) : !billId ? (
        <div className="space-y-3 p-5">
          <p className="text-sm text-slate-500">Bàn này chưa có hóa đơn.</p>
          {counter ? (
            <>
              {counter.prepare.isError && <p role="alert" className="text-sm text-rose-700">{cashShiftError(counter.prepare.error)}</p>}
              <button
                type="button"
                className="btn-primary w-full"
                disabled={counter.prepare.isPending || counter.bills.isFetching}
                onClick={() => counter.prepare.mutate(selected)}
              >
                {counter.prepare.isPending ? 'Đang lập hóa đơn…' : 'Lập hóa đơn tại quầy'}
              </button>
            </>
          ) : canPrepare && (
            <>
              {prepare.isError &&
                prepare.variables?.checkoutId === checkoutId && (
                  <p role="alert" className="text-sm text-rose-700">
                    {cashShiftError(prepare.error)}
                  </p>
                )}
              <button
                type="button"
                className="btn-primary w-full"
                disabled={prepare.isPending}
                onClick={() => prepare.mutate({ ...selected, checkoutId })}
              >
                {prepare.isPending ? 'Đang tạo hóa đơn…' : 'Tạo hóa đơn'}
              </button>
            </>
          )}
        </div>
      ) : bill.isPending ? (
        <p role="status" className="p-5 text-sm text-slate-500">
          Đang tải hóa đơn…
        </p>
      ) : bill.isError ? (
        <div className="space-y-3 p-5">
          <p role="alert" className="text-sm text-rose-700">
            {cashShiftError(bill.error)}
          </p>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => void bill.refetch()}
          >
            Thử lại
          </button>
        </div>
      ) : (
        <>
          {tab === 'incoming' && bill.data.status === 'Unpaid' && (
            <LoyaltyPhoneForm
              key={`loyalty:${billId}`}
              billId={billId}
              restaurantId={restaurantId}
              shiftId={cashShiftId}
              customerRef={bill.data.customerRef}
              subTotal={bill.data.subTotal}
              adjustments={bill.data.adjustments}
            />
          )}
          {tab === 'incoming' && bill.data.status === 'Unpaid' && (
            <BillVoucherForm
              key={`voucher:${billId}`}
              billId={billId}
              restaurantId={restaurantId}
              shiftId={cashShiftId}
              adjustments={bill.data.adjustments}
              actions={
                <>
                  <PrintPaymentSlip
                    billId={billId}
                    checkoutId={checkoutId}
                    cashShiftId={cashShiftId}
                    canPrintQr={selected.status === 'Prepared' || selected.status === 'Presented'}
                    onPrint={printBill}
                    onWatchPayment={(paymentId) => onWatchPayOsPayment(paymentId, `Bàn ${tableName(selected)}`)}
                  />
                  {checkoutId && (selected.status === 'Presented' || selected.status === 'Prepared') && (
                    <RecallBillButton
                      key={checkoutId}
                      billId={billId}
                      checkoutId={checkoutId}
                      tableSessionId={selected.tableSessionId}
                      cashShiftId={cashShiftId}
                      restaurantId={restaurantId}
                    />
                  )}
                </>
              }
            />
          )}
          {tab === 'paid' && bill.data.status === 'Paid' && (
            <div className="border-b border-slate-200 px-5 py-4">
              <button type="button" className="btn-secondary" onClick={() => void printBill().catch(() => toast.error('Không thể mở bản in.'))}>
                In hóa đơn
              </button>
            </div>
          )}
          <BillSummary bill={bill.data} paid={tab === 'paid'} />
          {tab === 'paid' && bill.data.status === 'Paid' && (
            <CashHandoverPanel
              key={`paid-handover:${billId}`}
              billId={billId}
              shiftId={cashShiftId}
              registerId={cashRegisterId}
              restaurantId={restaurantId}
              onPaid={onPaid}
              paid
            />
          )}
          {tab === 'incoming' && bill.data.status === 'Unpaid' && (
            <CashHandoverModal
              key={`cash-modal:${billId}`}
              table={`Bàn ${tableName(selected)}`}
              formattedTotal={new Intl.NumberFormat('vi-VN', {
                style: 'currency',
                currency: bill.data.currency || 'VND',
              }).format(bill.data.totalAmount)}
            >
              <CashHandoverPanel
                checkoutStatus={selected.status}
                checkoutId={checkoutId}
                tableSessionId={selected.tableSessionId}
                totalAmount={bill.data.totalAmount}
                billId={billId}
                shiftId={cashShiftId}
                registerId={cashRegisterId}
                restaurantId={restaurantId}
                onPaid={onPaid}
              />
            </CashHandoverModal>
          )}
        </>
      )}
    </section>
  )
}
