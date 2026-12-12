import { useState } from 'react'
import { isAxiosError } from 'axios'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Modal } from '../../../../components/Modal/Modal'
import { getLoyaltyMembers } from '../../loyalty/api/loyaltyMembersApi'
import { cashShiftError } from '../../shifts/api/cashShiftApi'
import { createJointBill, previewJointBill } from '../api/jointBillApi'
import type { BillItemReturn, JointBillInput } from '../types/jointBill'
import type { useTableBillingList } from '../hooks/useTableBillingList'
import type { BillingEntry } from '../types/types'
import { money } from '../utils/billingDisplay'
import { BillSummary } from './BillSummary'
import { BillVoucherPicker } from './BillVoucherPicker'
import { SplitBillModal } from './SplitBillModal'
import { ReturnItemsModal } from './ReturnItemsModal'

export function JointBillDraft({ entry, counter, restaurantId, cashShiftId }: {
  entry: BillingEntry
  counter: ReturnType<typeof useTableBillingList>
  restaurantId: string
  cashShiftId: string
}) {
  const [extraSessions, setExtraSessions] = useState<string[]>([])
  const [tableSelection, setTableSelection] = useState<string[] | null>(null)
  const [showItemCollection, setShowItemCollection] = useState(false)
  const [showReturns, setShowReturns] = useState(false)
  const [returns, setReturns] = useState<BillItemReturn[]>([])
  const [phone, setPhone] = useState('')
  const [voucher, setVoucher] = useState('')
  const [showVoucherPicker, setShowVoucherPicker] = useState(false)
  const [customerConfirmed, setCustomerConfirmed] = useState(false)
  const [quote, setQuote] = useState({ phoneNumber: '', voucherCode: '' })
  const client = useQueryClient()
  const input = {
    primarySessionId: entry.tableSessionId,
    tableSessionIds: [entry.tableSessionId, ...extraSessions],
    cashShiftId,
    phoneNumber: quote.phoneNumber || null,
    voucherCode: quote.voucherCode || null,
    confirmLoyaltyCustomer: customerConfirmed,
    ...(returns.length > 0 ? { returns } : {}),
  }
  const previewKey = ['cashier', 'joint-bill-preview', restaurantId, input]
  const preview = useQuery({
    queryKey: previewKey,
    queryFn: ({ signal }) => previewJointBill(restaurantId, input, signal),
    retry: false,
  })
  const create = useMutation({
    mutationFn: async (body: JointBillInput & { previewToken: string }) => {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(body)))
      const fingerprint = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
      const storageKey = ['cashier', 'joint-bill', restaurantId, fingerprint].join(':')
      const requestId = sessionStorage.getItem(storageKey) ?? crypto.randomUUID()
      sessionStorage.setItem(storageKey, requestId)
      const result = await createJointBill(restaurantId, body, requestId)
      if (result.status === 'Prepared' || result.status === 'PreviewChanged') sessionStorage.removeItem(storageKey)
      return result
    },
    onSuccess: async (result) => {
      if (result.status === 'PreviewChanged') {
        await client.cancelQueries({ queryKey: previewKey, exact: true })
        client.setQueryData(previewKey, result)
        return
      }
      await client.invalidateQueries({ queryKey: ['cashier', 'billing-queue', restaurantId, cashShiftId] })
    },
  })
  const details = preview.data?.preview
  const splitDraft = preview.data?.itemCollectionDraft
  const returnableItems = details?.items?.filter((line) => (line.maxReturnQuantity ?? 0) > 0) ?? []
  const pendingOrderCount = details?.pendingOrderCount ?? 0
  const canCreate = !!details && !pendingOrderCount && details.bill.items.length > 0 &&
    !details.requiresCustomerConfirmation &&
    (preview.data?.status === 'PreviewChanged' || preview.data?.canCreate !== false)
  const customerRef = details?.customerRef
  const member = useQuery({
    queryKey: ['cashier', 'joint-preview-member', restaurantId, customerRef, quote.phoneNumber],
    enabled: !!customerRef && !!quote.phoneNumber && !preview.isError,
    queryFn: async ({ signal }) => {
      const result = await getLoyaltyMembers(restaurantId, 1, 20, quote.phoneNumber, signal)
      return result.items.find((item) => item.customerId === customerRef) ?? null
    },
    retry: false,
  })
  const tierAdjustment = details?.bill.adjustments?.find((adjustment) => adjustment.type === 'LoyaltyTier')
  const multi = extraSessions.length > 0
  const dirty = phone.trim() !== quote.phoneNumber
  const usePreviewToCreate = multi || Boolean(quote.phoneNumber || quote.voucherCode) || returns.length > 0
  const busy = create.isPending || counter.prepare.isPending
  const uncertain = isAxiosError(create.error) && (!create.error.response || create.error.response.status >= 500)
  const billCreated = Boolean(create.data?.jointBillId)
  const editingDisabled = busy || uncertain || billCreated
  const appliedVouchers = details?.bill.adjustments?.filter((adjustment) => adjustment.type === 'Voucher') ?? []

  function applyVoucher(code: string) {
    create.reset()
    setQuote((current) => ({ ...current, voucherCode: code }))
    if (code === quote.voucherCode) void preview.refetch()
    setShowVoucherPicker(false)
  }
  const available = [...(counter.tables.data ?? [])].filter(([id]) =>
    id !== entry.tableSessionId && !counter.bills.data?.get(id)?.billId &&
    !counter.bills.data?.get(id)?.jointBillId,
  )
  const selectedTables = extraSessions.flatMap((id) =>
    (counter.tables.data?.get(id) ?? []).map((table) => table.tableCode),
  )

  return (
    <>
      <div className="border-b border-slate-100 text-sm">
        <details className="group/loyalty">
          <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 px-4 py-2 text-xs hover:bg-slate-50 focus-visible:outline-emerald-600 [&::-webkit-details-marker]:hidden">
            <span className="shrink-0 font-semibold text-slate-700">Thành viên</span>
            <span className="ml-auto min-w-0 truncate text-right text-slate-600">
              {member.data
                ? `${member.data.loyaltyTierName} · ${member.data.availablePoints.toLocaleString('vi-VN')} điểm`
                : quote.phoneNumber || 'Thêm số điện thoại'}
            </span>
            <span aria-hidden="true" className="size-1.5 shrink-0 rotate-45 border-r border-b border-slate-500 transition-transform group-open/loyalty:rotate-[225deg]" />
          </summary>
          <form className="space-y-2 px-4 pb-3" onSubmit={(event) => {
            event.preventDefault()
            create.reset()
            if (dirty) {
              setCustomerConfirmed(false)
              setQuote((current) => ({ ...current, phoneNumber: phone.trim() }))
            } else void preview.refetch()
          }}>
            <div className="flex flex-wrap items-center gap-2">
              <input
                aria-label="Số điện thoại tích điểm"
                className="min-h-9 min-w-0 flex-1 basis-36 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
                type="tel" pattern="0[0-9]{9}" maxLength={10} autoComplete="off"
                placeholder="Nhập số điện thoại"
                value={phone} disabled={editingDisabled} onChange={(event) => setPhone(event.target.value)}
              />
              <button type="submit" className="btn-secondary min-h-9 rounded-lg px-3 py-1.5 disabled:opacity-50"
                disabled={editingDisabled || !dirty}>
                {quote.phoneNumber ? 'Đổi SĐT' : 'Lưu'}
              </button>
            </div>
          </form>
          {member.data && (
            <div className="mx-4 mb-2.5 space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs">
              <div>
                <p className="font-semibold text-slate-800">{member.data.customerName} ({member.data.normalizedPhone})</p>
                <p className="mt-0.5 text-slate-500">
                  Hạng <span className="font-medium text-slate-700">{member.data.loyaltyTierName}</span>
                  {member.data.discountPercent > 0 && ` (−${member.data.discountPercent}%)`}
                  {' · Khả dụng '}
                  <span className="font-medium text-emerald-800">{member.data.availablePoints.toLocaleString('vi-VN')} điểm</span>
                  {member.data.moneyPerRedeemedPoint > 0 && ` (${money.format(member.data.moneyPerRedeemedPoint)}/điểm)`}
                </p>
              </div>
              {tierAdjustment && (
                <p className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-emerald-800">
                  Ưu đãi hạng · {money.format(-tierAdjustment.amount)}
                </p>
              )}
            </div>
          )}
          {member.isError && <p role="alert" className="px-4 pb-2 text-xs text-rose-700">{cashShiftError(member.error)}</p>}
        </details>
        <div className="flex items-center gap-2 border-t border-slate-100 px-4 py-2">
          <button type="button" className="flex h-9 min-w-0 flex-1 items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 text-left font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            disabled={editingDisabled} onClick={() => {
              setVoucher(quote.voucherCode)
              setShowVoucherPicker(true)
            }}>
            <span className="truncate">{appliedVouchers.length ? quote.voucherCode : 'Áp dụng ưu đãi'}</span>
            {appliedVouchers.length > 0 && (
              <span className="shrink-0 text-emerald-800">{money.format(-appliedVouchers.reduce((total, adjustment) => total + adjustment.amount, 0))}</span>
            )}
          </button>
          {quote.voucherCode && (
            <button type="button" className="h-9 shrink-0 rounded-lg border border-slate-200 px-3 text-rose-700 disabled:opacity-50"
              disabled={editingDisabled} onClick={() => applyVoucher('')}>Gỡ mã</button>
          )}
          {selectedTables.length > 0 && (
            <span className="max-w-24 truncate rounded-full bg-emerald-50 px-2 py-1 text-xs text-emerald-800"
              title={selectedTables.join(' · ')}>{selectedTables.join(' · ')}</span>
          )}
          <details className="relative shrink-0" onKeyDown={(event) => {
            if (event.key === 'Escape') event.currentTarget.open = false
          }}>
            <summary aria-label="Thao tác hóa đơn" title="Thao tác hóa đơn"
              className="grid size-9 cursor-pointer list-none place-items-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
              <span aria-hidden="true" className="text-lg leading-none">⋮</span>
            </summary>
            <div className="absolute right-0 z-10 mt-1 w-44 space-y-1 rounded-lg border border-slate-200 bg-white p-1 shadow-md">
              <button type="button" aria-haspopup="dialog"
                className="block w-full rounded-md px-3 py-2 text-left font-medium text-slate-700 hover:bg-emerald-50 disabled:text-slate-400 disabled:hover:bg-transparent"
                disabled={editingDisabled} onClick={(event) => {
                  const menu = event.currentTarget.closest('details')
                  if (menu) menu.open = false
                  setTableSelection(extraSessions)
                }}>
                Gộp hóa đơn
              </button>
              <button type="button" aria-haspopup="dialog"
                className="block w-full rounded-md px-3 py-2 text-left font-medium text-slate-700 hover:bg-emerald-50 disabled:text-slate-400"
                disabled={editingDisabled || multi || !details}
                onClick={(event) => {
                  const menu = event.currentTarget.closest('details')
                  if (menu) menu.open = false
                  setShowItemCollection(true)
                }}>
                Tách hóa đơn
              </button>
              <button type="button" aria-haspopup="dialog"
                className="block w-full rounded-md px-3 py-2 text-left font-medium text-slate-700 hover:bg-emerald-50 disabled:text-slate-400"
                disabled={editingDisabled || preview.data?.canEditReturns === false || !returnableItems.length}
                onClick={(event) => {
                  const menu = event.currentTarget.closest('details')
                  if (menu) menu.open = false
                  setShowReturns(true)
                }}>
                Điều chỉnh món
              </button>
            </div>
          </details>
        </div>
        {showItemCollection && details && (
          <SplitBillModal restaurantId={restaurantId} input={input}
            lines={details.items ?? []} onClose={() => setShowItemCollection(false)} />
        )}
        {showReturns && (
          <ReturnItemsModal items={returnableItems} returns={returns}
            table={`Bàn ${entry.tables.map((table) => table.tableCode).join(' · ')}`}
            onClose={() => setShowReturns(false)}
            onApply={(next) => {
              create.reset()
              setReturns(next.filter((item) => returnableItems.some((line) => line.orderItemId === item.orderItemId)))
              setShowReturns(false)
            }} />
        )}
        {tableSelection && (
          <Modal title="Gộp hóa đơn" subtitle={`Bàn ${entry.tables.map((table) => table.tableCode).join(' · ')}`}
            onClose={() => setTableSelection(null)}>
            <div className="space-y-4 p-5 text-sm">
              <p className="text-slate-600">Chọn bàn muốn tính chung.</p>
              <div className="max-h-64 space-y-2 overflow-y-auto">
                {available.length === 0 && <p className="text-slate-500">Chưa có bàn khác để chọn.</p>}
                {available.map(([id, tables]) => (
                  <label key={id} className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 px-3 py-2.5 has-checked:border-emerald-300 has-checked:bg-emerald-50">
                    <input
                      type="checkbox"
                      className="accent-emerald-700"
                      checked={tableSelection.includes(id)}
                      disabled={tableSelection.length >= 19 && !tableSelection.includes(id)}
                      onChange={(event) => setTableSelection(event.target.checked
                        ? [...tableSelection, id] : tableSelection.filter((value) => value !== id))}
                    />
                    <span className="min-w-0">
                      <span className="block font-semibold">Bàn {tables.map((table) => table.tableCode).join(' · ')}</span>
                      <span className="block text-xs text-slate-500">{[...new Set(tables.map((table) => table.areaName))].filter(Boolean).join(' · ')}</span>
                    </span>
                  </label>
                ))}
              </div>
              {multi && details && (
                <dl className="space-y-1 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  {details.sessions.map((session) => (
                    <div key={session.tableSessionId} className="flex justify-between gap-2">
                      <dt>Bàn {session.tables.map((table) => table.tableCode).join(' · ')}</dt>
                      <dd>{money.format(session.totalAmount)}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <div className="flex flex-wrap justify-end gap-2">
                <button type="button" className="btn-secondary" onClick={() => setTableSelection(null)}>Quay lại</button>
                <button type="button" className="btn-primary" onClick={() => {
                  const selected = tableSelection.filter((id) => available.some(([availableId]) => availableId === id))
                  if (extraSessions.some((id) => !selected.includes(id))) {
                    const keptItems = details?.items?.filter((line) =>
                      line.tableSessionId === entry.tableSessionId || selected.includes(line.tableSessionId),
                    )
                    setReturns((current) => current.filter((item) => keptItems?.some((line) => line.orderItemId === item.orderItemId)))
                  }
                  setExtraSessions(selected)
                  setCustomerConfirmed(false)
                  create.reset()
                  setTableSelection(null)
                }}>Xem tạm tính</button>
              </div>
            </div>
          </Modal>
        )}
        {showVoucherPicker && (
          <BillVoucherPicker restaurantId={restaurantId} appliedIds={appliedVouchers.map((adjustment) => adjustment.voucherId)}
            onSelect={setVoucher} onClose={() => setShowVoucherPicker(false)}>
            <form className="flex items-center gap-2" onSubmit={(event) => {
              event.preventDefault()
              if (voucher.trim() && !editingDisabled) applyVoucher(voucher.trim())
            }}>
              <input className="field min-w-0 flex-1" aria-label="Mã ưu đãi" placeholder="Nhập hoặc chọn mã"
                value={voucher} onChange={(event) => setVoucher(event.target.value)} />
              <button type="submit" className="btn-primary shrink-0" disabled={!voucher.trim() || editingDisabled}>Áp dụng</button>
            </form>
          </BillVoucherPicker>
        )}
        <div className="empty:hidden space-y-2 px-4 pb-3 pt-1">
          {dirty && <p className="text-xs text-slate-500">Lưu thay đổi số điện thoại để cập nhật tạm tính.</p>}
          {multi && (details?.requiresCustomerConfirmation || customerConfirmed) && (
            <label className="flex items-center gap-2 text-amber-900">
              <input type="checkbox" checked={customerConfirmed} disabled={!input.phoneNumber || dirty || busy || uncertain || billCreated}
                onChange={(event) => setCustomerConfirmed(event.target.checked)} />
              Xác nhận dùng {input.phoneNumber || 'SĐT đã chọn'} để nhận điểm cho cả hóa đơn.
            </label>
          )}
          {preview.isFetching && !details && <p role="status">Đang tải tạm tính…</p>}
          {pendingOrderCount > 0 && (
            <p role="status" className="rounded-lg bg-amber-50 p-2 text-amber-900">
              Có {pendingOrderCount} đơn chờ xác nhận. Xử lý các đơn này trước khi lập hóa đơn.
            </p>
          )}
          {details && !pendingOrderCount && !details.bill.items.length && (
            <p role="status" className="text-slate-500">Chưa có món đủ điều kiện tính tiền.</p>
          )}
          {preview.isError && <p role="alert" className="text-rose-700">{cashShiftError(preview.error)}</p>}
          {preview.isError && returns.length > 0 && (
            <button type="button" className="btn-secondary" disabled={editingDisabled} onClick={() => {
              create.reset()
              setReturns([])
            }}>Bỏ lựa chọn trả món</button>
          )}
          {create.isError && <p role="alert" className="text-rose-700">{cashShiftError(create.error)}</p>}
          {counter.prepare.isError && <p role="alert" className="text-rose-700">{cashShiftError(counter.prepare.error)}</p>}
          {create.data?.status === 'PreviewChanged' && (
            <p role="status" className="rounded-lg bg-amber-50 p-2 text-amber-900">
              Tạm tính đã thay đổi. Kiểm tra số tiền mới trước khi lập lại.
            </p>
          )}
        </div>
      </div>
      {splitDraft?.status === 'Draft' && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-100 bg-amber-50 px-4 py-3 text-sm">
          <div>
            <p className="font-semibold text-amber-950">Bàn đang có phiếu tách</p>
            <p className="text-amber-800">{money.format(splitDraft.amount.totalAmount)} đang chờ xử lý</p>
          </div>
          <button type="button" className="btn-secondary" onClick={() => setShowItemCollection(true)}>
            Xem phiếu tách
          </button>
        </div>
      )}
      {details && !preview.isError && <BillSummary bill={details.bill} paid={false} preview previewItems={details.items} />}
      <div className="bg-slate-50/50 px-4 pb-4">
        <button type="button" className="btn-primary w-full"
          disabled={busy || billCreated || counter.bills.isFetching ||
            (!uncertain && (dirty || !canCreate || preview.isError || preview.isFetching))}
          onClick={() => {
            if (!usePreviewToCreate) counter.prepare.mutate(entry)
            else if (uncertain && create.variables) create.mutate(create.variables)
            else if (details) create.mutate({ ...input, previewToken: details.previewToken })
          }}>
          {busy ? 'Đang lập hóa đơn…' : uncertain ? 'Thử lại yêu cầu lập hóa đơn' : multi ? 'Lập hóa đơn chung' : 'Lập hóa đơn tại quầy'}
        </button>
        {billCreated && (
          <button type="button" className="btn-secondary mt-2 w-full" onClick={() => void counter.bills.refetch()}>
            Tải lại danh sách hóa đơn
          </button>
        )}
      </div>
    </>
  )
}
