import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toDataURL } from 'qrcode'
import { toast } from 'react-toastify'
import { Modal } from '../../../../components/Modal/Modal'
import { formatCurrencyInput } from '../../../../utils/currency'
import { cashShiftError } from '../../shifts/api/cashShiftApi'
import { presentBillAtCounter } from '../api/billApi'
import {
  cancelSplitCollection,
  cancelSplitCollectionQr,
  createSplitCollection,
  createSplitCollectionPayOs,
  paySplitCollectionCash,
  previewSplitCollection,
  reconcileSplitCollectionPayOs,
} from '../api/splitCollectionApi'
import { cashHandoverSchema } from '../schemas/cashHandoverSchema'
import type { PaymentCollection } from '../types/splitCollection'
import type { CashPaymentResult, CashierBill } from '../types/types'
import { money } from '../utils/billingDisplay'

export function SplitBillModal({
  restaurantId,
  cashShiftId,
  tableSessionId,
  checkoutId,
  checkoutStatus,
  billId,
  bill,
  collections,
  allocations,
  tableLabel,
  onClose,
  onPaid,
}: {
  restaurantId: string
  cashShiftId: string
  tableSessionId: string
  checkoutId: string
  checkoutStatus: string
  billId: string
  bill: CashierBill
  collections: PaymentCollection[]
  allocations: { billLineId: string; allocatedQuantity: number }[]
  tableLabel: string
  onClose: () => void
  onPaid: (payment: CashPaymentResult) => void
}) {
  const queryClient = useQueryClient()
  const [selected, setSelected] = useState<Record<string, number>>({})
  const [cashInput, setCashInput] = useState('')
  const [generatedQr, setGeneratedQr] = useState<{ code: string; url: string } | null>(null)
  const createKey = useRef<string | null>(null)
  const payKey = useRef<{ collectionId: string; key: string } | null>(null)
  const qrKey = useRef<{ collectionId: string; key: string } | null>(null)
  const settledHandled = useRef(false)

  useEffect(() => {
    if (bill.status !== 'Paid' || settledHandled.current) return
    settledHandled.current = true
    const lastPaid = collections
      .filter((item) => item.status === 'Paid')
      .at(-1)
    toast.success('Đã thu đủ toàn bộ hóa đơn.')
    onPaid({
      billId,
      amount: lastPaid?.preview.amount.totalAmount ?? bill.totalAmount,
      changeAmount: 0,
    })
    onClose()
  }, [bill.status, bill.totalAmount, billId, collections, onPaid, onClose])

  const allocatedByLine = new Map(
    allocations.map((row) => [row.billLineId, row.allocatedQuantity]),
  )
  const remainingLines = bill.items
    .map((line) => {
      const used = allocatedByLine.get(line.billLineId) ?? 0
      const remaining = Math.max(0, Math.floor(line.quantity - used))
      return { ...line, remaining }
    })
    .filter((line) => line.remaining > 0)

  const activeDraft = collections.find((item) => item.status === 'Draft') ?? null
  const paidCollections = collections.filter((item) => item.status === 'Paid')
  const amountPaid = paidCollections.reduce(
    (sum, item) => sum + item.preview.amount.totalAmount,
    0,
  )
  const remainingTotal = Math.max(0, bill.totalAmount - amountPaid)

  const pickedItems = remainingLines
    .map((line) => ({
      billId,
      billLineId: line.billLineId,
      quantity: Math.min(line.remaining, selected[line.billLineId] ?? 0),
    }))
    .filter((item) => item.quantity > 0)

  const previewRequest = {
    cashShiftId,
    billIds: [] as string[],
    items: pickedItems,
  }

  const preview = useQuery({
    queryKey: ['cashier', 'split-preview', restaurantId, billId, pickedItems],
    queryFn: ({ signal }) =>
      previewSplitCollection(restaurantId, previewRequest, signal),
    enabled: !activeDraft && pickedItems.length > 0,
    retry: false,
  })

  const pendingQrAttempt = activeDraft?.attempts.find(
    (attempt) =>
      attempt.methodCode !== 'Cash' &&
      (attempt.status === 'Pending' || attempt.status === 'Creating'),
  )
  const unresolvedQrAttempt = activeDraft?.attempts.find(
    (attempt) =>
      attempt.methodCode !== 'Cash' &&
      (attempt.status === 'Unknown' || attempt.status === 'ReviewRequired'),
  )
  const draftAmount = activeDraft?.preview.amount.totalAmount ?? 0

  const qrCode = pendingQrAttempt?.qrCode
  const qrImage = generatedQr?.code === qrCode ? generatedQr?.url : null

  useEffect(() => {
    if (!qrCode) return
    let active = true
    void toDataURL(qrCode, { margin: 4, width: 320 })
      .then((url) => {
        if (active) setGeneratedQr({ code: qrCode, url })
      })
      .catch(() => {
        if (active) setGeneratedQr(null)
      })
    return () => {
      active = false
    }
  }, [qrCode])

  const activeCollectionId = activeDraft?.paymentCollectionId
  const pendingQrAttemptId = pendingQrAttempt?.attemptId
  useEffect(() => {
    if (!activeCollectionId || !pendingQrAttemptId) return
    const timer = window.setInterval(() => {
      void reconcileSplitCollectionPayOs(restaurantId, activeCollectionId)
        .then(async (updated) => {
          if (updated.status === 'Paid') {
            await queryClient.invalidateQueries({ queryKey: ['cashier'] })
            const paidBill = updated.preview.bills.find((b) => b.billId === billId)
            if (paidBill && paidBill.remainingAfter <= 0) {
              settledHandled.current = true
              toast.success('Đã thu đủ toàn bộ hóa đơn.')
              onPaid({
                billId,
                amount: updated.preview.amount.totalAmount,
                changeAmount: 0,
              })
              onClose()
            } else {
              toast.success(`Đã thu phần tách ${updated.code}.`)
            }
          }
        })
        .catch(() => {})
    }, 3500)
    return () => window.clearInterval(timer)
  }, [
    activeCollectionId,
    pendingQrAttemptId,
    restaurantId,
    billId,
    queryClient,
    onPaid,
    onClose,
  ])

  async function ensurePresented() {
    if (checkoutStatus === 'Prepared') {
      await presentBillAtCounter(tableSessionId, checkoutId)
    }
  }

  const createPart = useMutation({
    mutationFn: async () => {
      if (!pickedItems.length) throw new Error('Chọn ít nhất 1 món để tách bill.')
      const key = createKey.current ?? crypto.randomUUID()
      createKey.current = key
      await ensurePresented()
      return createSplitCollection(restaurantId, previewRequest, key)
    },
    onSuccess: async () => {
      createKey.current = null
      setSelected({})
      setCashInput('')
      await queryClient.invalidateQueries({ queryKey: ['cashier'] })
    },
  })

  const cancelDraft = useMutation({
    mutationFn: (collectionId: string) =>
      cancelSplitCollection(restaurantId, collectionId),
    onSuccess: async () => {
      setCashInput('')
      setGeneratedQr(null)
      await queryClient.invalidateQueries({ queryKey: ['cashier'] })
    },
  })

  const payCash = useMutation({
    mutationFn: async ({
      collectionId,
      cashReceived,
    }: {
      collectionId: string
      cashReceived: number
    }) => {
      await ensurePresented()
      const currentKey =
        payKey.current?.collectionId === collectionId
          ? payKey.current.key
          : crypto.randomUUID()
      payKey.current = { collectionId, key: currentKey }
      return paySplitCollectionCash(
        restaurantId,
        collectionId,
        cashShiftId,
        cashReceived,
        currentKey,
      )
    },
    onSuccess: async (updated) => {
      payKey.current = null
      setCashInput('')
      await queryClient.invalidateQueries({ queryKey: ['cashier'] })
      const billPart = updated.preview.bills.find((b) => b.billId === billId)
      const changeAmount = Math.max(
        0,
        (updated.attempts.find((a) => a.status === 'Paid')?.cashReceived ??
          updated.preview.amount.totalAmount) - updated.preview.amount.totalAmount,
      )
      if (billPart && billPart.remainingAfter <= 0) {
        settledHandled.current = true
        toast.success('Đã thu đủ toàn bộ hóa đơn.')
        onPaid({
          billId,
          amount: updated.preview.amount.totalAmount,
          changeAmount,
        })
        onClose()
      } else {
        toast.success(
          `Đã thu ${money.format(updated.preview.amount.totalAmount)} (${updated.code}). Tiếp tục tách phần còn lại.`,
        )
      }
    },
  })

  const startPayOs = useMutation({
    mutationFn: async (collectionId: string) => {
      await ensurePresented()
      const currentKey =
        qrKey.current?.collectionId === collectionId
          ? qrKey.current.key
          : crypto.randomUUID()
      qrKey.current = { collectionId, key: currentKey }
      return createSplitCollectionPayOs(
        restaurantId,
        collectionId,
        cashShiftId,
        currentKey,
      )
    },
    onSuccess: async () => {
      qrKey.current = null
      await queryClient.invalidateQueries({ queryKey: ['cashier'] })
    },
  })

  const reconcilePayOs = useMutation({
    mutationFn: (collectionId: string) =>
      reconcileSplitCollectionPayOs(restaurantId, collectionId),
    onSuccess: async (updated) => {
      cancelDraft.reset()
      await queryClient.invalidateQueries({ queryKey: ['cashier'] })
      if (updated.status === 'Paid') {
        const billPart = updated.preview.bills.find((b) => b.billId === billId)
        if (billPart && billPart.remainingAfter <= 0) {
          settledHandled.current = true
          toast.success('Đã thu đủ toàn bộ hóa đơn.')
          onPaid({
            billId,
            amount: updated.preview.amount.totalAmount,
            changeAmount: 0,
          })
          onClose()
        } else {
          toast.success(`Đã thu phần tách ${updated.code}.`)
        }
      } else {
        const unresolvedAttempt = updated.attempts.find(
          (attempt) =>
            attempt.methodCode !== 'Cash' &&
            (attempt.status === 'Unknown' || attempt.status === 'ReviewRequired'),
        )
        if (unresolvedAttempt) {
          toast.warning(
            unresolvedAttempt.reconciliationReason ||
              'Chưa xác minh được giao dịch PayOS. Chưa thể thu tiền mặt.',
          )
        } else {
          toast.info('Giao dịch PayOS chưa thanh toán.')
        }
      }
    },
  })

  const cancelQr = useMutation({
    mutationFn: (collectionId: string) =>
      cancelSplitCollectionQr(restaurantId, collectionId),
    onSuccess: async () => {
      cancelDraft.reset()
      setGeneratedQr(null)
      await queryClient.invalidateQueries({ queryKey: ['cashier'] })
    },
  })

  const busy =
    createPart.isPending ||
    cancelDraft.isPending ||
    payCash.isPending ||
    startPayOs.isPending ||
    reconcilePayOs.isPending ||
    cancelQr.isPending

  const parsedCash = cashHandoverSchema.safeParse(cashInput)
  const cashSufficient = parsedCash.success && parsedCash.data >= draftAmount
  const cashChange = cashSufficient ? parsedCash.data - draftAmount : 0
  const paymentError = unresolvedQrAttempt
    ? reconcilePayOs.error || cancelQr.error
    : cancelDraft.error ||
      payCash.error ||
      startPayOs.error ||
      reconcilePayOs.error ||
      cancelQr.error

  function setLineQty(billLineId: string, next: number, max: number) {
    createPart.reset()
    createKey.current = null
    const clamped = Math.max(0, Math.min(max, next))
    setSelected((current) => ({ ...current, [billLineId]: clamped }))
  }

  return (
    <Modal
      title="Tách hóa đơn theo món"
      subtitle={`${tableLabel} · Còn lại ${money.format(remainingTotal)}`}
      onClose={() => {
        if (!busy) onClose()
      }}
    >
      <div className="space-y-4 p-5 text-sm">
        <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
          <div>
            <p className="text-xs text-slate-500">Tổng hóa đơn</p>
            <p className="font-bold text-slate-900">{money.format(bill.totalAmount)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Đã thu</p>
            <p className="font-bold text-emerald-700">{money.format(amountPaid)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Còn lại</p>
            <p className="font-bold text-amber-800">{money.format(remainingTotal)}</p>
          </div>
        </div>

        {paidCollections.length > 0 && (
          <div className="space-y-1.5 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-900">
              Các phần đã thanh toán ({paidCollections.length})
            </p>
            {paidCollections.map((item) => (
              <div
                key={item.paymentCollectionId}
                className="flex items-center justify-between text-xs text-emerald-900"
              >
                <span>{item.code}</span>
                <strong>{money.format(item.preview.amount.totalAmount)}</strong>
              </div>
            ))}
          </div>
        )}

        {activeDraft ? (
          <div className="space-y-4 rounded-2xl border border-emerald-300 bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs text-slate-500">Phần tách đang thu · {activeDraft.code}</p>
                <p className="text-xl font-bold text-emerald-800">
                  {money.format(draftAmount)}
                </p>
              </div>
              {!pendingQrAttempt && !unresolvedQrAttempt && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => cancelDraft.mutate(activeDraft.paymentCollectionId)}
                  className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                >
                  Hủy phần tách
                </button>
              )}
            </div>

            {pendingQrAttempt ? (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                <p className="font-semibold text-slate-800">
                  Quét mã VietQR để thanh toán phần này
                </p>
                {qrImage ? (
                  <img
                    src={qrImage}
                    alt="QR thanh toán PayOS"
                    className="mx-auto size-52 rounded-xl border border-slate-200 bg-white p-2"
                  />
                ) : qrCode ? (
                  <p role="status" className="text-xs text-slate-500">
                    Đang tạo ảnh mã QR…
                  </p>
                ) : pendingQrAttempt.checkoutUrl ? (
                  <a
                    href={pendingQrAttempt.checkoutUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                  >
                    PayOS chưa trả mã QR. Mở trang thanh toán
                  </a>
                ) : (
                  <p role="alert" className="text-xs text-rose-700">
                    PayOS chưa trả mã QR hoặc đường dẫn thanh toán. Hãy kiểm tra PayOS hoặc hủy QR trước khi thu tiền mặt.
                  </p>
                )}
                {pendingQrAttempt.reconciliationReason && (
                  <p className="text-xs text-amber-800">
                    {pendingQrAttempt.reconciliationReason}
                  </p>
                )}
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      reconcilePayOs.mutate(activeDraft.paymentCollectionId)
                    }
                    className="btn-primary"
                  >
                    {reconcilePayOs.isPending ? 'Đang kiểm tra…' : 'Kiểm tra PayOS'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => cancelQr.mutate(activeDraft.paymentCollectionId)}
                    className="btn-secondary"
                  >
                    Hủy QR / Thu tiền mặt
                  </button>
                </div>
              </div>
            ) : unresolvedQrAttempt ? (
              <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-center">
                <p className="font-semibold text-amber-950">
                  {unresolvedQrAttempt.status === 'Unknown'
                    ? 'Chưa xác minh được giao dịch PayOS.'
                    : 'Giao dịch PayOS cần được đối soát.'}
                </p>
                <p className="text-xs text-amber-900">
                  {unresolvedQrAttempt.reconciliationReason ||
                    'Giao dịch chưa được xác minh. Tạm khóa thu tiền mặt và hủy phần tách để tránh ghi nhận trùng.'}
                </p>
                {unresolvedQrAttempt.status === 'Unknown' ? (
                  <div className="flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        reconcilePayOs.mutate(activeDraft.paymentCollectionId)
                      }
                      className="btn-primary"
                    >
                      {reconcilePayOs.isPending ? 'Đang kiểm tra…' : 'Kiểm tra PayOS'}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        cancelQr.mutate(activeDraft.paymentCollectionId)
                      }
                      className="btn-secondary"
                    >
                      {cancelQr.isPending ? 'Đang xác minh/hủy QR…' : 'Hủy QR / Thu tiền mặt'}
                    </button>
                  </div>
                ) : (
                  <p role="alert" className="text-xs font-semibold text-rose-700">
                    Không thể thu tiền hoặc hủy phần tách cho đến khi giao dịch được đối soát.
                    Vui lòng liên hệ quản lý hoặc bộ phận hỗ trợ.
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-slate-700">
                      Tiền khách đưa
                    </label>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setCashInput(String(Math.round(draftAmount)))}
                      className="text-xs font-semibold text-emerald-700 hover:underline"
                    >
                      Đủ {money.format(draftAmount)}
                    </button>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    disabled={busy}
                    value={formatCurrencyInput(cashInput)}
                    onChange={(event) => {
                      const digits = event.target.value.replace(/\./g, '')
                      if (/^\d*$/.test(digits)) setCashInput(digits)
                    }}
                    placeholder="Nhập số tiền mặt khách đưa (đ)"
                    className="field w-full"
                  />
                  {cashInput && !cashSufficient && (
                    <p className="text-xs text-rose-700">
                      {parsedCash.success
                        ? 'Tiền khách đưa chưa đủ cho phần tách này.'
                        : parsedCash.error.issues[0]?.message}
                    </p>
                  )}
                  <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
                    <span className="text-slate-600">Tiền thừa trả khách</span>
                    <strong className="text-emerald-800">
                      {money.format(cashChange)}
                    </strong>
                  </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={busy || !cashSufficient}
                    onClick={() => {
                      if (parsedCash.success) {
                        payCash.mutate({
                          collectionId: activeDraft.paymentCollectionId,
                          cashReceived: parsedCash.data,
                        })
                      }
                    }}
                    className="btn-primary w-full"
                  >
                    {payCash.isPending ? 'Đang xác nhận…' : 'Thu tiền mặt phần này'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      startPayOs.mutate(activeDraft.paymentCollectionId)
                    }
                    className="btn-secondary w-full"
                  >
                    {startPayOs.isPending ? 'Đang tạo QR…' : 'Tạo QR PayOS phần này'}
                  </button>
                </div>
              </div>
            )}

            {paymentError && (
              <p role="alert" className="text-xs text-rose-700">
                {cashShiftError(paymentError)}
              </p>
            )}
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-slate-800">
                Chọn món cho lần thanh toán này
              </p>
              {remainingLines.length > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    createPart.reset()
                    createKey.current = null
                    setSelected(
                      Object.fromEntries(
                        remainingLines.map((line) => [
                          line.billLineId,
                          line.remaining,
                        ]),
                      ),
                    )
                  }}
                  className="text-xs font-semibold text-emerald-700 hover:underline"
                >
                  Chọn hết phần còn lại
                </button>
              )}
            </div>

            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
              {remainingLines.length === 0 ? (
                <p className="text-slate-500">Không còn món nào chưa thanh toán.</p>
              ) : (
                remainingLines.map((line) => {
                  const qty = selected[line.billLineId] ?? 0
                  return (
                    <div
                      key={line.billLineId}
                      className={`flex items-center gap-3 rounded-xl border p-3 ${
                        qty > 0
                          ? 'border-emerald-300 bg-emerald-50/60'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-slate-800">
                          {line.item.name}
                        </p>
                        {line.item.options?.map((option) => (
                          <p key={option.optionId} className="text-xs text-slate-500">
                            {option.name} × {option.quantity}
                          </p>
                        ))}
                        <p className="mt-0.5 text-xs text-slate-500">
                          {money.format(line.unitPriceSnapshot)} · Còn {line.remaining} phần
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Giảm ${line.item.name}`}
                          disabled={busy || qty === 0}
                          onClick={() =>
                            setLineQty(line.billLineId, qty - 1, line.remaining)
                          }
                          className="grid size-9 place-items-center rounded-lg border border-slate-200 bg-white font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                        >
                          −
                        </button>
                        <span className="min-w-7 text-center font-semibold tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          aria-label={`Tăng ${line.item.name}`}
                          disabled={busy || qty >= line.remaining}
                          onClick={() =>
                            setLineQty(line.billLineId, qty + 1, line.remaining)
                          }
                          className="grid size-9 place-items-center rounded-lg border border-slate-200 bg-white font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {pickedItems.length > 0 && (
              <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                {preview.isPending ? (
                  <p className="text-slate-500">Đang tạm tính phần tách…</p>
                ) : preview.isError ? (
                  <p role="alert" className="text-rose-700">
                    {cashShiftError(preview.error)}
                  </p>
                ) : (
                  preview.data && (
                    <>
                      <div className="flex justify-between text-slate-600">
                        <span>Tạm tính món tách</span>
                        <span>{money.format(preview.data.amount.subTotal)}</span>
                      </div>
                      {preview.data.amount.discountAmount > 0 && (
                        <div className="flex justify-between text-slate-600">
                          <span>Giảm giá phân bổ</span>
                          <span>
                            −{money.format(preview.data.amount.discountAmount)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between text-slate-600">
                        <span>VAT + Phí dịch vụ</span>
                        <span>
                          {money.format(
                            preview.data.amount.vatAmount +
                              preview.data.amount.serviceAmount,
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between border-t border-slate-200 pt-1.5 text-sm font-bold text-emerald-800">
                        <span>Tổng phần tách này</span>
                        <span>{money.format(preview.data.amount.totalAmount)}</span>
                      </div>
                    </>
                  )
                )}
              </div>
            )}

            {createPart.isError && (
              <p role="alert" className="text-xs text-rose-700">
                {cashShiftError(createPart.error)}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <button
                type="button"
                className="btn-secondary"
                disabled={busy}
                onClick={onClose}
              >
                Đóng
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={
                  busy ||
                  pickedItems.length === 0 ||
                  preview.isPending ||
                  preview.isError
                }
                onClick={() => createPart.mutate()}
              >
                {createPart.isPending ? 'Đang tạo phần tách…' : 'Thu tiền phần đã chọn'}
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}
