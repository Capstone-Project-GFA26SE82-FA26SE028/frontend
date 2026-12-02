import { Icon } from '../../../../components/Icon/Icon'
import { Modal } from '../../../../components/Modal/Modal'
import type { CashPaymentResult } from '../types/types'
import { money } from '../utils/billingDisplay'

export function CashPaymentSuccess({ payment, onClose }: {
  payment: CashPaymentResult & { table: string }
  onClose: () => void
}) {
  return (
    <Modal title="Đã thanh toán tiền" onClose={onClose}>
      <div className="space-y-4 p-5 sm:p-6">
        <div role="status" className="space-y-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-5 text-center">
          <span className="mx-auto grid size-11 place-items-center rounded-full bg-emerald-100 text-emerald-800">
            <Icon name="check" size={24} />
          </span>
          {payment.table && <p className="mt-1 text-sm text-emerald-800">Bàn {payment.table}</p>}
          <p className="text-3xl font-bold tabular-nums text-emerald-900">{money.format(payment.amount)}</p>
          {payment.changeAmount > 0 && (
            <p className="border-t border-emerald-200 pt-3 text-sm text-emerald-900">
              Tiền thừa trả khách <strong>{money.format(payment.changeAmount)}</strong>
            </p>
          )}
        </div>
        <button type="button" className="btn-primary w-full" onClick={onClose}>Xong</button>
      </div>
    </Modal>
  )
}
