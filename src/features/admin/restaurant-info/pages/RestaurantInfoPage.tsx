import { useAppSelector } from '../../../../app/hooks'
import { PageHeading } from '../../../../components/PageHeading/PageHeading'
import { Panel } from '../../../../components/Panel/Panel'
import { restaurantError } from '../api/restaurantApi'
import { RestaurantForm } from '../components/RestaurantForm'
import { useRestaurantInfo } from '../hooks/useRestaurantInfo'

export function RestaurantInfoPage() {
  const user = useAppSelector((state) => state.auth.session?.user)
  const restaurantId = user?.restaurantId ?? ''
  const { detail, save } = useRestaurantInfo(restaurantId)

  return (
    <>
      <PageHeading
        title="Thông tin nhà hàng"
        description="Quản lý địa chỉ, tọa độ giao hàng Lalamove, hotline, logo và giờ mở cửa của nhà hàng."
      />
      {!restaurantId ? (
        <p className="text-sm text-slate-600">Tài khoản chưa được gán nhà hàng.</p>
      ) : detail.isPending ? (
        <p role="status" className="text-sm text-slate-600">Đang tải thông tin nhà hàng…</p>
      ) : detail.isError ? (
        <div className="space-y-3 rounded-2xl bg-white p-5">
          <p role="alert" className="text-sm text-rose-800">{restaurantError(detail.error)}</p>
          <button type="button" className="btn-secondary" onClick={() => void detail.refetch()}>
            Thử lại
          </button>
        </div>
      ) : (
        <Panel className="overflow-hidden">
          <RestaurantForm
            key={`${restaurantId}:${detail.dataUpdatedAt}`}
            restaurant={detail.data}
            pending={save.isPending}
            onSave={(values, logoFile) => save.mutateAsync({ values, logoFile })}
          />
        </Panel>
      )}
    </>
  )
}
