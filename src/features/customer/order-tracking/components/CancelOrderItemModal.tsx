import { useState } from 'react'
import { toast } from 'react-toastify'
import { Modal } from '../../../../components/Modal/Modal'
import { orderTrackingError } from '../api/orderTrackingApi'
import { useRequestItemCancellation } from '../hooks/useOrderTracking'
import type { CustomerOrder, OrderLine } from '../types/types'

const QUICK_REASONS = [
  'Đặt nhầm món',
  'Đổi ý / không dùng nữa',
  'Chờ lâu quá',
]

export function CancelOrderItemModal({
  target,
  onClose,
}: {
  target: { order: CustomerOrder; item: OrderLine }
  onClose: () => void
}) {
  const { order, item } = target
  const remaining = Math.max(
    1,
    item.remainingQuantity ?? item.quantity - (item.cancelledQuantity ?? 0),
  )
  const [quantity, setQuantity] = useState(1)
  const [reason, setReason] = useState(QUICK_REASONS[0])
  const [attempt, setAttempt] = useState<{
    orderItemId: string
    quantity: number
    reason: string
    key: string
  } | null>(null)
  const mutation = useRequestItemCancellation()

  function submit() {
    if (mutation.isPending) return
    const trimmed = reason.trim()
    if (!trimmed) return
    const payload = attempt ?? {
      orderItemId: item.orderItemId,
      quantity,
      reason: trimmed,
      key: crypto.randomUUID(),
    }
    setAttempt(payload)
    mutation.mutate(payload, {
      onSuccess: () => {
        toast.success('Đã gửi yêu cầu hủy món tới nhân viên phục vụ.')
        onClose()
      },
    })
  }

  return (
    <Modal
      title="Yêu cầu hủy món"
      subtitle={`${order.orderNumber} · Tối đa ${remaining} phần`}
      onClose={() => {
        if (!mutation.isPending) onClose()
      }}
    >
      <div className="space-y-4 p-5 text-sm">
        <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5">
          <p className="font-semibold text-ink">{item.nameSnapshot}</p>
          <p className="mt-0.5 text-xs text-muted">
            Số lượng còn lại: {remaining} phần
          </p>
        </div>

        <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">
          Chỉ có thể hủy phần món chưa bắt đầu chế biến. Yêu cầu sẽ được gửi để nhân viên phục vụ xác nhận.
        </p>

        <div className="flex items-center justify-between gap-3">
          <span className="font-semibold text-ink">Số lượng muốn hủy</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Giảm số lượng hủy"
              disabled={mutation.isPending || !!attempt || quantity <= 1}
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="grid size-9 place-items-center rounded-xl border border-stone-200 bg-white font-bold hover:bg-mint disabled:opacity-40"
            >
              −
            </button>
            <span className="min-w-7 text-center font-semibold tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              aria-label="Tăng số lượng hủy"
              disabled={mutation.isPending || !!attempt || quantity >= remaining}
              onClick={() => setQuantity((q) => Math.min(remaining, q + 1))}
              className="grid size-9 place-items-center rounded-xl border border-stone-200 bg-white font-bold hover:bg-mint disabled:opacity-40"
            >
              +
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="customer-cancel-reason" className="block font-semibold text-ink">
            Lý do hủy món
          </label>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_REASONS.map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={mutation.isPending || !!attempt}
                onClick={() => setReason(preset)}
                className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                  reason === preset
                    ? 'border-brand bg-mint text-brand'
                    : 'border-stone-200 text-muted hover:bg-stone-50'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
          <textarea
            id="customer-cancel-reason"
            rows={2}
            maxLength={1000}
            disabled={mutation.isPending || !!attempt}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Nhập lý do hủy món..."
            className="field w-full"
          />
        </div>

        {mutation.isError && (
          <p role="alert" className="text-xs text-rose-700">
            {orderTrackingError(mutation.error)}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button
            type="button"
            className="btn-secondary"
            disabled={mutation.isPending}
            onClick={onClose}
          >
            Đóng
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={mutation.isPending || !reason.trim()}
            onClick={submit}
          >
            {mutation.isPending
              ? 'Đang gửi…'
              : attempt
                ? 'Thử lại gửi yêu cầu'
                : `Gửi yêu cầu hủy (${quantity})`}
          </button>
        </div>
      </div>
    </Modal>
  )
}
