import { useRef, useState } from 'react'
import { isAxiosError } from 'axios'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { Modal } from '../../../../components/Modal/Modal'
import { cashShiftError } from '../../shifts/api/cashShiftApi'
import { cancelSingleBill } from '../api/billApi'
import { returnSessionItem } from '../api/splitCollectionApi'
import { prepareCounterBill } from '../api/tableBillingApi'
import type { ReturnableItem } from '../types/splitCollection'
import { money } from '../utils/billingDisplay'

const QUICK_REASONS = [
  'Trả lại nước / đồ uống chưa khui',
  'Khách đổi ý / không dùng nữa',
  'Trả món khi tính tiền',
]

export function ReturnItemsModal({
  restaurantId,
  tableSessionId,
  tableLabel,
  items,
  existingBill,
  onClose,
  onCompleted,
}: {
  restaurantId: string
  tableSessionId: string
  tableLabel: string
  items: ReturnableItem[]
  existingBill?: {
    billId: string
    checkoutId: string
    cashShiftId: string
  }
  onClose: () => void
  onCompleted: (nextBillId?: string | null) => void
}) {
  const queryClient = useQueryClient()
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [reason, setReason] = useState(QUICK_REASONS[0])
  const attemptKeys = useRef(new Map<string, string>())
  const cancelledBill = useRef(false)
  const completedItems = useRef(new Set<string>())
  const prepareKey = useRef<string | null>(null)

  const eligibleItems = items.filter((item) => item.quantity > 0)
  const selected = eligibleItems
    .map((item) => ({ item, quantity: quantities[item.orderItemId] ?? 0 }))
    .filter((entry) => entry.quantity > 0)
  const totalSelectedQty = selected.reduce((sum, entry) => sum + entry.quantity, 0)
  const totalReturnValue = selected.reduce(
    (sum, entry) => sum + entry.item.unitPrice * entry.quantity,
    0,
  )
  const remainingAllAfter =
    eligibleItems.reduce((sum, item) => sum + item.quantity, 0) - totalSelectedQty

  const submit = useMutation({
    mutationFn: async () => {
      const trimmedReason = reason.trim()
      if (!selected.length) throw new Error('Chọn ít nhất 1 món hoặc đồ uống cần trả lại.')
      if (!trimmedReason) throw new Error('Vui lòng nhập lý do trả món.')

      if (existingBill && !cancelledBill.current) {
        const cancelResult = await cancelSingleBill(
          restaurantId,
          tableSessionId,
          existingBill.checkoutId,
        )
        if (!cancelResult.orderingReopened) {
          throw new Error('Hóa đơn đang xử lý hủy, chưa thể trả món. Vui lòng thử lại.')
        }
        const payosKey = [
          'cashier',
          'payos',
          existingBill.billId,
          existingBill.checkoutId,
          existingBill.cashShiftId,
        ].join(':')
        sessionStorage.removeItem(payosKey)
        sessionStorage.removeItem(`${payosKey}:paymentId`)
        cancelledBill.current = true
      }

      for (const entry of selected) {
        if (completedItems.current.has(entry.item.orderItemId)) continue
        const key =
          attemptKeys.current.get(entry.item.orderItemId) ?? crypto.randomUUID()
        attemptKeys.current.set(entry.item.orderItemId, key)
        await returnSessionItem(
          restaurantId,
          tableSessionId,
          {
            orderItemId: entry.item.orderItemId,
            quantity: entry.quantity,
            reason: trimmedReason,
          },
          key,
        )
        completedItems.current.add(entry.item.orderItemId)
      }

      if (existingBill && remainingAllAfter > 0) {
        const key = prepareKey.current ?? crypto.randomUUID()
        prepareKey.current = key
        try {
          const recreated = await prepareCounterBill(tableSessionId, key)
          return recreated.billId ?? null
        } catch (error) {
          if (
            isAxiosError(error) &&
            error.response?.data?.result?.status === 'NoBillableItems'
          ) {
            return null
          }
          throw error
        }
      }

      return null
    },
    onSuccess: async (nextBillId) => {
      await queryClient.invalidateQueries({ queryKey: ['cashier'] })
      toast.success(`Đã trả lại ${totalSelectedQty} phần món/nước.`)
      onCompleted(nextBillId)
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: ['cashier'] })
    },
  })

  function changeQty(orderItemId: string, next: number, max: number) {
    submit.reset()
    attemptKeys.current.delete(orderItemId)
    completedItems.current.delete(orderItemId)
    const clamped = Math.max(0, Math.min(max, next))
    setQuantities((current) => ({ ...current, [orderItemId]: clamped }))
  }

  return (
    <Modal
      title="Trả lại món / nước khi tính tiền"
      subtitle={tableLabel}
      onClose={() => {
        if (!submit.isPending) onClose()
      }}
    >
      <div className="space-y-4 p-5 text-sm">
        {existingBill && (
          <p className="rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
            Hóa đơn hiện tại chưa nhận tiền. Hệ thống sẽ mở khóa hóa đơn, ghi nhận trả món và tự lập lại hóa đơn mới theo số lượng còn lại.
          </p>
        )}

        <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
          {eligibleItems.length === 0 ? (
            <p className="text-slate-500">Không có món nào để trả lại.</p>
          ) : (
            eligibleItems.map((item) => {
              const qty = quantities[item.orderItemId] ?? 0
              return (
                <div
                  key={item.orderItemId}
                  className={`flex items-center gap-3 rounded-xl border p-3 ${
                    qty > 0
                      ? 'border-emerald-300 bg-emerald-50/60'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-800">{item.name}</p>
                    {item.options?.map((option) => (
                      <p key={option.optionId} className="text-xs text-slate-500">
                        {option.name} × {option.quantity}
                      </p>
                    ))}
                    <p className="mt-0.5 text-xs text-slate-500">
                      Đơn giá {money.format(item.unitPrice)} · Đang tính {item.quantity} phần
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={`Giảm số lượng trả ${item.name}`}
                      disabled={submit.isPending || qty === 0}
                      onClick={() => changeQty(item.orderItemId, qty - 1, item.quantity)}
                      className="grid size-9 place-items-center rounded-lg border border-slate-200 bg-white font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      −
                    </button>
                    <span className="min-w-7 text-center font-semibold tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      aria-label={`Tăng số lượng trả ${item.name}`}
                      disabled={submit.isPending || qty >= item.quantity}
                      onClick={() => changeQty(item.orderItemId, qty + 1, item.quantity)}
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

        <div className="space-y-2">
          <p className="font-semibold text-slate-800">Lý do trả lại</p>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_REASONS.map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={submit.isPending}
                onClick={() => setReason(preset)}
                className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                  reason === preset
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
          <input
            type="text"
            aria-label="Lý do trả lại món"
            maxLength={1000}
            disabled={submit.isPending}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Nhập lý do trả món / nước..."
            className="field w-full"
          />
        </div>

        {totalSelectedQty > 0 && (
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm">
            <span className="text-slate-600">
              Trả lại <strong>{totalSelectedQty}</strong> phần (tạm tính giảm)
            </span>
            <strong className="text-emerald-800">
              −{money.format(totalReturnValue)}
            </strong>
          </div>
        )}

        {submit.isError && (
          <p role="alert" className="text-sm text-rose-700">
            {cashShiftError(submit.error)}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button
            type="button"
            className="btn-secondary"
            disabled={submit.isPending}
            onClick={onClose}
          >
            Đóng
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={submit.isPending || totalSelectedQty === 0 || !reason.trim()}
            onClick={() => submit.mutate()}
          >
            {submit.isPending ? 'Đang xử lý…' : 'Xác nhận trả món'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
