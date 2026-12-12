import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Modal } from '../../../../components/Modal/Modal'
import { cashShiftError } from '../../shifts/api/cashShiftApi'
import { reconcileJointBillPayOs, updateJointBill } from '../api/jointBillApi'
import type { JointBill } from '../types/jointBill'
import { PrintPaymentSlip } from './PrintPaymentSlip'

export function JointBillActions({ bill, billCode, restaurantId, cashShiftId, onPrint, onWatchPayment, onCancelled }: {
  bill: JointBill
  billCode: string | null
  restaurantId: string
  cashShiftId: string
  onPrint: (method: string, qrImage?: string) => Promise<void>
  onWatchPayment: (paymentId: string) => void
  onCancelled: () => void
}) {
  const [confirmation, setConfirmation] = useState<'recall' | 'cancel' | null>(null)
  const client = useQueryClient()
  const billId = bill.billId
  const checkoutId = bill.checkoutId
  const cancel = confirmation === 'cancel'
  async function change(action: 'print' | 'recall' | 'cancel') {
    if (!bill.jointBillId) throw new Error('Không tìm thấy hóa đơn chung.')
    try {
      const result = await updateJointBill(restaurantId, bill.jointBillId, action)
      if (action === 'print' && result.status !== 'Printed') throw new Error('Phiếu chưa được phát hành.')
      if (action === 'cancel' && result.status !== 'Cancelled') throw new Error('Đang xử lý hủy hóa đơn. Vui lòng thử lại.')
      if (action === 'recall' && result.status !== 'Prepared') throw new Error('Phiếu chưa được thu hồi.')
      if (action !== 'print' && billId && checkoutId) {
        const key = ['cashier', 'payos', billId, checkoutId, cashShiftId].join(':')
        sessionStorage.removeItem(key)
        sessionStorage.removeItem(key + ':paymentId')
      }
      client.setQueryData(['cashier', 'joint-bill', restaurantId, bill.jointBillId], result)
      if (action === 'cancel') onCancelled()
    } finally {
      void client.invalidateQueries({ queryKey: ['cashier'] })
    }
  }
  const operation = useMutation({
    mutationFn: change,
    onSuccess: () => setConfirmation(null),
  })
  const reconcile = useMutation({
    mutationFn: () => {
      if (!billId || !billCode) throw new Error('Không tìm thấy mã hóa đơn để đối soát.')
      return reconcileJointBillPayOs(restaurantId, billId, billCode)
    },
    onSettled: () => client.invalidateQueries({ queryKey: ['cashier'] }),
  })
  const title = cancel ? 'Hủy lập hóa đơn' : 'Thu hồi phiếu tính tiền'
  const actionStyle = 'inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-lg border px-2.5 text-sm font-medium disabled:opacity-50'

  return (
    <>
      {bill.canPrint && billId && checkoutId && (
        <PrintPaymentSlip billId={billId} checkoutId={checkoutId} cashShiftId={cashShiftId}
          canPrintQr={!operation.isPending} onPrint={onPrint}
          onWatchPayment={onWatchPayment} onQrReady={() => change('print')} />
      )}
      {bill.canRecall && (bill.status === 'Printed' || bill.code === 'PaymentInProgress') && (
        <button type="button" className={`${actionStyle} border-rose-200 text-rose-700 hover:bg-rose-50`} disabled={operation.isPending}
          onClick={() => { operation.reset(); setConfirmation('recall') }}>Thu hồi</button>
      )}
      {bill.canCancel && (
        <details className="relative shrink-0" onKeyDown={(event) => {
          if (event.key === 'Escape') event.currentTarget.open = false
        }}>
          <summary aria-label="Thao tác hóa đơn" title="Thao tác hóa đơn"
            className="grid size-9 cursor-pointer list-none place-items-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
            <span aria-hidden="true" className="text-lg leading-none">⋮</span>
          </summary>
          <div className="absolute right-0 z-10 mt-1 w-max rounded-lg border border-slate-200 bg-white p-1 shadow-md">
            <button type="button" className="rounded-md px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
              disabled={operation.isPending} onClick={(event) => {
                const menu = event.currentTarget.closest('details')
                if (menu) menu.open = false
                operation.reset()
                setConfirmation('cancel')
              }}>
              {bill.status === 'Cancelling' ? 'Tiếp tục hủy' : 'Hủy lập hóa đơn'}
            </button>
          </div>
        </details>
      )}
      {bill.code === 'PendingReconciliation' && (
        <div className="w-full space-y-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          <p role="status">PayOS chưa xác nhận kết quả. Hóa đơn đang chờ đối soát.</p>
          {reconcile.isError && <p role="alert">{cashShiftError(reconcile.error)}</p>}
          <button type="button" className="rounded-lg border border-amber-300 px-3 py-1.5 font-semibold hover:bg-amber-100 disabled:opacity-50"
            disabled={reconcile.isPending} onClick={() => reconcile.mutate()}>
            {reconcile.isPending ? 'Đang đối soát…' : 'Kiểm tra giao dịch PayOS'}
          </button>
        </div>
      )}
      {confirmation && (
        <Modal title={title} onClose={() => { if (!operation.isPending) setConfirmation(null) }}>
          <div className="space-y-4 p-5">
            <p className="text-sm text-slate-600">{cancel
              ? 'Các bàn sẽ hiện riêng để lập hóa đơn mới. VietQR cũ sẽ được kiểm tra trước khi hủy.'
              : 'Giữ hóa đơn và các bàn đã chọn. Sau khi cập nhật số tiền, in phiếu mới để giao cho khách.'}</p>
            {operation.isError && <p role="alert" className="text-sm text-rose-700">{cashShiftError(operation.error)}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-secondary" disabled={operation.isPending} onClick={() => setConfirmation(null)}>Quay lại</button>
              <button type="button" className="btn-primary" disabled={operation.isPending} onClick={() => operation.mutate(confirmation)}>
                {operation.isPending ? 'Đang xử lý…' : 'Xác nhận'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
