import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { Modal } from '../../../../components/Modal/Modal'
import { cashShiftError } from '../../shifts/api/cashShiftApi'
import { recallBill } from '../api/billApi'
import type { BillingQueue } from '../types/types'

export function RecallBillButton({ billId, checkoutId, tableSessionId, cashShiftId, restaurantId }: {
  billId: string
  checkoutId: string
  tableSessionId: string
  cashShiftId: string
  restaurantId: string
}) {
  const client = useQueryClient()
  const [open, setOpen] = useState(false)
  const queueKey = ['cashier', 'billing-queue', restaurantId, cashShiftId, 'incoming']
  const recall = useMutation({
    mutationFn: () => recallBill(tableSessionId, checkoutId),
    onSuccess: async () => {
      const key = ['cashier', 'payos', billId, checkoutId, cashShiftId].join(':')
      sessionStorage.removeItem(key)
      sessionStorage.removeItem(key + ':paymentId')
      await client.cancelQueries({ queryKey: queueKey })
      client.setQueriesData<BillingQueue>({ queryKey: queueKey }, (queue) =>
        queue && {
          ...queue,
          items: queue.items.map((entry) =>
            entry.checkoutId === checkoutId ? { ...entry, status: 'Prepared' } : entry,
          ),
        },
      )
      setOpen(false)
      toast.success('Đã thu hồi phiếu. In và giao lại phiếu trước khi thu tiền.')
    },
    onSettled: () => client.invalidateQueries({ queryKey: ['cashier'] }),
  })

  function close() {
    if (!recall.isPending) setOpen(false)
  }

  return (
    <>
      <button
        type="button"
        aria-label="Thu hồi phiếu tính tiền"
        title="Thu hồi phiếu tính tiền"
        className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-lg border border-rose-200 px-2.5 text-sm font-medium text-rose-700 hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
        onClick={() => {
          recall.reset()
          setOpen(true)
        }}
      >
        Thu hồi
      </button>
      {open && (
        <Modal title="Thu hồi phiếu tính tiền?" onClose={close}>
          <div className="space-y-4 p-5 sm:p-6">
            <p className="text-sm text-slate-600">Sau khi thu hồi, mã VietQR cũ sẽ hết hiệu lực. Bấm In phiếu để tạo mã mới, rồi giao phiếu cho khách.</p>
            {recall.isError && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{cashShiftError(recall.error)}</p>}
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" className="btn-secondary" disabled={recall.isPending} onClick={close}>Quay lại</button>
              <button type="button" className="btn-primary bg-rose-700 hover:bg-rose-800" disabled={recall.isPending} onClick={() => recall.mutate()}>
                {recall.isPending ? 'Đang thu hồi…' : 'Xác nhận thu hồi'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
