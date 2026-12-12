import { useId, useState } from 'react'
import { Modal } from '../../../../components/Modal/Modal'
import { cashShiftError } from '../../shifts/api/cashShiftApi'
import type { useTakeawayOrders } from '../hooks/useTakeawayOrders'
import type { CashierTakeawayOrder } from '../types/types'

export function RejectTakeawayOrderButton({
  order,
  reject,
  disabled,
}: {
  order: CashierTakeawayOrder
  reject: ReturnType<typeof useTakeawayOrders>['reject']
  disabled: boolean
}) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const reasonId = useId()

  return (
    <>
      <button
        type="button"
        className="btn-secondary border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-50"
        disabled={disabled || reject.isPending}
        onClick={() => {
          reject.reset()
          setReason('')
          setOpen(true)
        }}
      >
        Từ chối đơn
      </button>
      {open && (
        <Modal
          title="Từ chối đơn online"
          subtitle={order.orderNumber}
          onClose={() => {
            if (!reject.isPending) setOpen(false)
          }}
        >
          <form className="space-y-4 p-5" onSubmit={(event) => {
            event.preventDefault()
            if (disabled || reject.isPending || !reason.trim()) return
            reject.mutate({ order, reason: reason.trim() }, { onSuccess: () => setOpen(false) })
          }}>
            <div className="space-y-1.5">
              <label htmlFor={reasonId} className="text-sm font-semibold">Lý do từ chối</label>
              <textarea
                id={reasonId}
                className="field resize-y"
                rows={3}
                required
                maxLength={1000}
                value={reason}
                disabled={reject.isPending}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Nhà hàng đã hết món"
              />
            </div>
            {reject.isError && <p role="alert" className="text-sm text-rose-700">{cashShiftError(reject.error)}</p>}
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" className="btn-secondary" disabled={reject.isPending} onClick={() => setOpen(false)}>Quay lại</button>
              <button
                type="submit"
                className="btn-primary bg-rose-700 hover:bg-rose-800"
                disabled={disabled || reject.isPending || !reason.trim()}
              >
                {reject.isPending ? 'Đang gửi…' : 'Xác nhận từ chối'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
