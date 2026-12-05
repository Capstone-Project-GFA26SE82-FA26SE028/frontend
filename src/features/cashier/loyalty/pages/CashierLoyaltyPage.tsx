import { useAppSelector } from '../../../../app/hooks'
import { PageHeading } from '../../../../components/PageHeading/PageHeading'
import { LoyaltyMembersPanel } from '../../../manager/loyalty/components/LoyaltyMembersPanel'

export function CashierLoyaltyPage() {
  const user = useAppSelector((state) => state.auth.session?.user)
  const restaurantId = user?.restaurantId || ''

  return (
    <div className="w-full max-w-6xl space-y-5 self-start rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
      <PageHeading
        eyebrow="Quầy thu ngân"
        title="Thành viên & điểm tích lũy"
        description="Tra cứu nhanh hạng thành viên, tổng chi tiêu và điểm khả dụng của khách hàng."
      />
      {!restaurantId ? (
        <p role="alert" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          Tài khoản chưa được gán nhà hàng. Vui lòng kiểm tra phân công.
        </p>
      ) : (
        <LoyaltyMembersPanel key={restaurantId} restaurantId={restaurantId} />
      )}
    </div>
  )
}
