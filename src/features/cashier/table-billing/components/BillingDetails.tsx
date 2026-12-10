import type { CashPaymentResult } from '../types/types'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getOnlineRestaurants } from '../../../customer/restaurants/api/restaurantApi'
import { cashShiftError } from '../../shifts/api/cashShiftApi'
import { getCashierBill, presentBillAtCounter } from '../api/billApi'
import { getJointBill } from '../api/jointBillApi'
import { getBillSplitCollections } from '../api/splitCollectionApi'
import type { BillingEntry, BillingTab } from '../types/types'
import { money, STATUS_NAMES, tableName } from '../utils/billingDisplay'
import { LoyaltyPhoneForm } from './LoyaltyPhoneForm'
import { BillVoucherForm } from './BillVoucherForm'
import { BillSummary } from './BillSummary'
import { RecallBillButton } from './RecallBillButton'
import { PrintPaymentSlip } from './PrintPaymentSlip'
import { CashHandoverModal } from './CashHandoverModal'
import { printReceipt } from '../utils/printReceipt'
import { CashHandoverPanel } from './CashHandoverPanel'
import { CounterCashForm } from './CounterCashForm'
import { JointBillDraft } from './JointBillDraft'
import { JointBillActions } from './JointBillActions'
import { CancelSingleBillButton } from './CancelSingleBillButton'
import { ReturnItemsModal } from './ReturnItemsModal'
import { SplitBillModal } from './SplitBillModal'
import { useCancelSingleBill } from '../hooks/useCancelSingleBill'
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
  const queryClient = useQueryClient()
  const [returnOpen, setReturnOpen] = useState(false)
  const [splitOpen, setSplitOpen] = useState(false)
  const [pendingSplitSessionId, setPendingSplitSessionId] = useState<string | null>(null)
  const { pending, cancellation } = useCancelSingleBill(restaurantId, cashShiftId, (entry, canPreview) => {
    if (!canPreview) counter?.clearSelection(entry.tableSessionId, entry.billId)
  })
  const pendingForTable = counter?.sessionId ? pending[counter.sessionId] : undefined
  const cancellationInProgress = pendingForTable && (!selected?.billId || selected.billId === pendingForTable.billId)
    ? pendingForTable : undefined
  const cancellationBusy = cancellation.isPending
  const jointId = selected?.jointBillId
  const joint = useQuery({
    queryKey: ['cashier', 'joint-bill', restaurantId, jointId],
    queryFn: ({ signal }) => getJointBill(restaurantId, jointId!, signal),
    enabled: !!jointId,
    retry: false,
  })
  const billId = jointId ? joint.data?.billId : selected?.billId
  const checkoutId = jointId ? joint.data?.checkoutId : selected?.checkoutId
  const canPrepare =
    tab === 'incoming' && selected?.status === 'Submitted' && !!checkoutId
  const bill = useQuery({
    queryKey: ['cashier', 'bill-details', billId],
    queryFn: ({ signal }) => getCashierBill(billId!, signal),
    enabled: !!billId,
    retry: false,
  })
  const splitCollections = useQuery({
    queryKey: ['cashier', 'split-collections', restaurantId, billId],
    queryFn: ({ signal }) => getBillSplitCollections(restaurantId, billId!, signal),
    enabled: tab === 'incoming' && !jointId && !!billId && bill.data?.status === 'Unpaid',
    retry: false,
  })
  const activeCollections = splitCollections.data?.collections ?? []
  const splitAllocations = splitCollections.data?.allocations ?? []
  const hasSplitCollections = activeCollections.length > 0 || splitAllocations.length > 0
  const splitPaidAmount = activeCollections
    .filter((item) => item.status === 'Paid')
    .reduce((sum, item) => sum + item.preview.amount.totalAmount, 0)

  useEffect(() => {
    if (
      pendingSplitSessionId &&
      selected?.tableSessionId === pendingSplitSessionId &&
      billId &&
      checkoutId &&
      !jointId &&
      bill.data?.status === 'Unpaid'
    ) {
      setPendingSplitSessionId(null)
      setSplitOpen(true)
    }
  }, [pendingSplitSessionId, selected?.tableSessionId, billId, checkoutId, jointId, bill.data?.status])

  useEffect(() => {
    setReturnOpen(false)
    setSplitOpen(false)
  }, [billId, selected?.tableSessionId])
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
  function jointActions() {
    return joint.data && (
      <JointBillActions key={jointId} bill={joint.data} billCode={selected?.billCode ?? null}
        restaurantId={restaurantId} cashShiftId={cashShiftId}
        onPrint={printBill} onWatchPayment={(paymentId) => {
          if (selected) onWatchPayOsPayment(paymentId, `Bàn ${tableName(selected)}`)
        }} onCancelled={() => counter?.select()} />
    )
  }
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
    if (!selected || !detailsRef.current || detailsRef.current.dataset.billId !== billId)
      throw new Error('Mở lại hóa đơn để in phiếu.')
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
    <section ref={detailsRef} data-bill-id={billId ?? undefined} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white lg:overflow-y-auto lg:overscroll-contain">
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
            {cancellationInProgress ? 'Đang hủy hóa đơn' : jointId && (selected.tableSessionIds?.length ?? 0) > 1 && tab === 'incoming' ? 'Hóa đơn chung' : tab === 'incoming' && selected.billId
              ? (selected.status === 'Prepared' ? 'Chờ giao phiếu' : 'Chờ thanh toán')
              : (STATUS_NAMES[selected.status] ?? selected.status)}
          </span>
        )}
      </header>
      {cancellationInProgress ? (
        <div className="space-y-3 p-5">
          <p role="status" className="text-sm text-slate-700">
            {cancellationBusy ? 'Đang xử lý hủy hóa đơn…' : 'Chưa xác nhận được đã giải phóng phiên. Bấm Tiếp tục hủy để kiểm tra lại.'}
          </p>
          {!cancellationBusy && (
            <button type="button" className="btn-secondary"
              onClick={() => cancellation.mutate(cancellationInProgress)}>Tiếp tục hủy</button>
          )}
        </div>
      ) : counter?.sessionId && counter.bills.isError ? (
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
      ) : jointId && joint.isPending ? (
        <p role="status" className="p-5 text-sm text-slate-500">Đang tải hóa đơn chung…</p>
      ) : jointId && joint.isError ? (
        <div className="space-y-2 p-5">
          <p role="alert" className="text-sm text-rose-700">{cashShiftError(joint.error)}</p>
          <button type="button" className="btn-secondary" onClick={() => void joint.refetch()}>Thử lại</button>
        </div>
      ) : joint.data && (!billId || joint.data.status === 'Cancelling' || joint.data.status === 'Cancelled') ? (
        <div className="space-y-3 p-5">
          <p className="text-sm text-slate-600">
            {joint.data.status === 'Cancelled' ? 'Hóa đơn đã hủy.' : 'Hóa đơn chung đang xử lý.'}
          </p>
          {jointActions()}
          <button type="button" className="btn-secondary" onClick={() => void joint.refetch()}>Kiểm tra lại</button>
        </div>
      ) : !billId && counter ? (
        <JointBillDraft key={selected.tableSessionId} entry={selected} counter={counter}
          restaurantId={restaurantId} cashShiftId={cashShiftId}
          onPrepareSplit={(targetSessionId) => setPendingSplitSessionId(targetSessionId)} />
      ) : !billId ? (
        <div className="space-y-3 p-5">
          <p className="text-sm text-slate-500">Bàn này chưa có hóa đơn.</p>
          {canPrepare && (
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
          {tab === 'incoming' && bill.data.status === 'Unpaid' && !hasSplitCollections && (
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
          {tab === 'incoming' && bill.data.status === 'Unpaid' && !hasSplitCollections && (
            <BillVoucherForm
              key={`voucher:${billId}`}
              billId={billId}
              restaurantId={restaurantId}
              shiftId={cashShiftId}
              adjustments={bill.data.adjustments}
              actions={jointId ? jointActions() :
                <>
                  <PrintPaymentSlip
                    billId={billId}
                    checkoutId={checkoutId}
                    cashShiftId={cashShiftId}
                    canPrintQr={selected.status === 'Prepared' || selected.status === 'Presented'}
                    onPrint={async (method, qrImage) => {
                      await printBill(method, qrImage)
                      if (!checkoutId || selected.status !== 'Prepared') return
                      try {
                        await presentBillAtCounter(selected.tableSessionId, checkoutId)
                      } finally {
                        await queryClient.invalidateQueries({ queryKey: ['cashier'] })
                      }
                    }}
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
                  {counter && checkoutId && (selected.status === 'Presented' || selected.status === 'Prepared') && (
                    <CancelSingleBillButton
                      key={checkoutId}
                      onConfirm={() => {
                        if (!cancellationBusy) cancellation.mutate({ ...selected, billId, checkoutId })
                      }}
                      extraItems={
                        <>
                          <button
                            type="button"
                            className="block w-full rounded-md px-3 py-2 text-left font-medium text-slate-700 hover:bg-emerald-50 disabled:text-slate-400"
                            disabled={cancellationBusy}
                            onClick={(event) => {
                              const menu = event.currentTarget.closest('details')
                              if (menu) menu.open = false
                              setSplitOpen(true)
                            }}
                          >
                            Tách hóa đơn
                          </button>
                          <button
                            type="button"
                            className="block w-full rounded-md px-3 py-2 text-left font-medium text-slate-700 hover:bg-emerald-50 disabled:text-slate-400"
                            disabled={cancellationBusy || !bill.data.items.some((item) => item.orderItemRef && item.quantity > 0)}
                            onClick={(event) => {
                              const menu = event.currentTarget.closest('details')
                              if (menu) menu.open = false
                              setReturnOpen(true)
                            }}
                          >
                            Trả món / nước
                          </button>
                        </>
                      }
                    />
                  )}
                  {!counter && checkoutId && (selected.status === 'Presented' || selected.status === 'Prepared') && (
                    <details className="relative shrink-0" onKeyDown={(event) => {
                      if (event.key === 'Escape') event.currentTarget.open = false
                    }}>
                      <summary aria-label="Thao tác tách bill và trả món" title="Thao tác thêm"
                        className="grid size-9 cursor-pointer list-none place-items-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
                        <span aria-hidden="true" className="text-lg leading-none">⋮</span>
                      </summary>
                      <div className="absolute right-0 z-10 mt-1 w-48 space-y-1 rounded-lg border border-slate-200 bg-white p-1 text-sm shadow-md">
                        <button type="button"
                          className="block w-full rounded-md px-3 py-2 text-left font-medium text-slate-700 hover:bg-emerald-50 disabled:text-slate-400"
                          disabled={cancellationBusy}
                          onClick={(event) => {
                            const menu = event.currentTarget.closest('details')
                            if (menu) menu.open = false
                            setSplitOpen(true)
                          }}>
                          Tách hóa đơn
                        </button>
                        <button type="button"
                          className="block w-full rounded-md px-3 py-2 text-left font-medium text-slate-700 hover:bg-emerald-50 disabled:text-slate-400"
                          disabled={cancellationBusy || !bill.data.items.some((item) => item.orderItemRef && item.quantity > 0)}
                          onClick={(event) => {
                            const menu = event.currentTarget.closest('details')
                            if (menu) menu.open = false
                            setReturnOpen(true)
                          }}>
                          Trả món / nước
                        </button>
                      </div>
                    </details>
                  )}
                </>
              }
            />
          )}
          {tab === 'incoming' && bill.data.status === 'Unpaid' && hasSplitCollections && (
            <div className="space-y-2 border-b border-emerald-100 bg-emerald-50/60 px-4 py-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-emerald-950">Đang tách hóa đơn theo món</p>
                  <p className="text-xs text-emerald-800">
                    Đã thu {money.format(splitPaidAmount)} · Còn lại {money.format(Math.max(0, bill.data.totalAmount - splitPaidAmount))}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-primary px-3 py-1.5 text-xs"
                  onClick={() => setSplitOpen(true)}
                >
                  Tách & thu tiếp
                </button>
              </div>
            </div>
          )}
          {tab === 'paid' && bill.data.status === 'Paid' && (
            <div className="border-b border-slate-200 px-5 py-4">
              <button type="button" className="btn-secondary" onClick={() => void printBill().catch(() => toast.error('Không thể mở bản in.'))}>
                In hóa đơn
              </button>
            </div>
          )}
          <BillSummary bill={joint.data ? {
            ...bill.data,
            items: joint.data.preview.bill.items,
          } : bill.data} paid={tab === 'paid'} combineReceiptItems={(joint.data?.preview.sessions.length ?? 0) > 1} />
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
          {tab === 'incoming' && bill.data.status === 'Unpaid' && !hasSplitCollections && (
            <CashHandoverModal
              key={`cash-modal:${billId}`}
              table={`Bàn ${tableName(selected)}`}
              formattedTotal={new Intl.NumberFormat('vi-VN', {
                style: 'currency',
                currency: bill.data.currency || 'VND',
              }).format(bill.data.totalAmount)}
            >
              {joint.data ? (
                joint.data.canPay && checkoutId ? (
                  <CounterCashForm billId={billId} checkoutId={checkoutId} shiftId={cashShiftId}
                    totalAmount={bill.data.totalAmount} onPaid={onPaid} />
                ) : (
                  <div className="space-y-2 p-5 sm:p-6">
                    <h3 className="font-semibold text-slate-800">
                      {joint.data.code === 'PendingReconciliation' ? 'Chờ đối soát PayOS' : 'Giao phiếu tại quầy'}
                    </h3>
                    <p className="text-sm text-slate-600">
                      {joint.data.code === 'PendingReconciliation'
                        ? 'Kiểm tra giao dịch PayOS trong chi tiết hóa đơn trước khi nhận tiền mặt.'
                        : 'In và giao phiếu cho khách, sau đó mở lại ô thu tiền mặt.'}
                    </p>
                  </div>
                )
              ) : (
                <CashHandoverPanel
                  checkoutStatus={selected.status}
                  checkoutId={checkoutId}
                  totalAmount={bill.data.totalAmount}
                  billId={billId}
                  shiftId={cashShiftId}
                  registerId={cashRegisterId}
                  restaurantId={restaurantId}
                  onPaid={onPaid}
                />
              )}
            </CashHandoverModal>
          )}
          {returnOpen && checkoutId && !jointId && (
            <ReturnItemsModal
              restaurantId={restaurantId}
              tableSessionId={selected.tableSessionId}
              tableLabel={`Bàn ${tableName(selected)}`}
              existingBill={{ billId, checkoutId, cashShiftId }}
              items={bill.data.items
                .filter((line): line is typeof line & { orderItemRef: string } => Boolean(line.orderItemRef) && line.quantity > 0)
                .map((line) => ({
                  orderItemId: line.orderItemRef,
                  name: line.item.name,
                  quantity: line.quantity,
                  unitPrice: line.unitPriceSnapshot,
                  status: line.item.status,
                  options: line.item.options,
                }))}
              onClose={() => setReturnOpen(false)}
              onCompleted={(nextBillId) => {
                setReturnOpen(false)
                if (!nextBillId) counter?.clearSelection(selected.tableSessionId, billId)
              }}
            />
          )}
          {splitOpen && checkoutId && !jointId && (
            <SplitBillModal
              restaurantId={restaurantId}
              cashShiftId={cashShiftId}
              tableSessionId={selected.tableSessionId}
              checkoutId={checkoutId}
              checkoutStatus={selected.status}
              billId={billId}
              bill={bill.data}
              collections={activeCollections}
              allocations={splitAllocations}
              tableLabel={`Bàn ${tableName(selected)}`}
              onClose={() => setSplitOpen(false)}
              onPaid={onPaid}
            />
          )}
        </>
      )}
    </section>
  )
}
