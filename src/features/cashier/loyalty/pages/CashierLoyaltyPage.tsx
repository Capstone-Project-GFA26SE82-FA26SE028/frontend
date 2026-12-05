import { useAppSelector } from '../../../../app/hooks'
import { LoyaltyMembersList } from '../components/LoyaltyMembersList'

export function CashierLoyaltyPage() {
  const user = useAppSelector((state) => state.auth.session?.user)
  const restaurantId = user?.restaurantId || ''

  return (
    <div className="w-full max-w-6xl space-y-5 self-start rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
      <h1 className="text-xl font-semibold">Thành viên & điểm tích lũy</h1>
      {!restaurantId ? (
        <p role="alert" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          Tài khoản chưa được gán nhà hàng. Vui lòng kiểm tra phân công.
        </p>
      ) : (
        <LoyaltyMembersList key={restaurantId} restaurantId={restaurantId} />
      )}
    </div>
  )
}
