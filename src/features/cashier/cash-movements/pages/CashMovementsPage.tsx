import { Link } from 'react-router-dom'
import { cashMovementError } from '../api/cashMovementApi'
import { CashMovements } from '../components/CashMovements'
import { useCashMovementShift } from '../hooks/useCashMovementShift'

export function CashMovementsPage() {
  const { user, restaurantId, workspace } = useCashMovementShift()
  const shift = workspace.data?.shift
  const ownsShift =
    shift?.cashierUserRef.toLowerCase() === user.userId.toLowerCase()

  return (
    <div className="w-full max-w-6xl self-start rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
      {!restaurantId ? (
        <p role="alert">Tài khoản chưa được gán nhà hàng.</p>
      ) : workspace.isPending ? (
        <p role="status">Đang kiểm tra ca làm việc…</p>
      ) : workspace.isError ? (
        <div className="space-y-3">
          <p role="alert" className="text-rose-700">
            {cashMovementError(workspace.error)}
          </p>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => void workspace.refetch()}
          >
            Thử lại
          </button>
        </div>
      ) : shift && ownsShift ? (
        <CashMovements key={shift.cashShiftId} shiftId={shift.cashShiftId} />
      ) : (
        <div className="space-y-3">
          <p>
            {shift
              ? 'Quầy đang có ca của thu ngân khác.'
              : 'Bạn cần mở ca để ghi nhận thu/chi.'}
          </p>
          <Link className="btn-secondary" to="/cashier">
            Về ca làm việc
          </Link>
        </div>
      )}
    </div>
  )
}
