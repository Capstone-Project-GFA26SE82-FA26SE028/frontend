import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { useAppSelector } from '../../../../app/hooks'
import { PageHeading } from '../../../../components/PageHeading/PageHeading'
import { Panel } from '../../../../components/Panel/Panel'
import {
  getRestaurant,
  restaurantError,
  saveRestaurant,
  uploadRestaurantLogo,
} from '../../../platform-admin/restaurants/api/restaurantApi'
import { RestaurantForm } from '../../../platform-admin/restaurants/components/RestaurantForm'
import type { RestaurantValues } from '../../../platform-admin/restaurants/schemas/restaurantSchema'

export function RestaurantInfoPage() {
  const user = useAppSelector((state) => state.auth.session?.user)
  const restaurantId = user?.restaurantId ?? ''
  const queryClient = useQueryClient()

  const detail = useQuery({
    queryKey: ['restaurant', restaurantId],
    queryFn: ({ signal }) => getRestaurant(restaurantId, signal),
    enabled: !!restaurantId,
  })

  const save = useMutation({
    mutationFn: async ({ values, logoFile }: { values: RestaurantValues; logoFile?: File }) => {
      const updated = await saveRestaurant(values, restaurantId)
      if (logoFile) {
        const logoUrl = await uploadRestaurantLogo(restaurantId, logoFile)
        return { ...updated, logoUrl }
      }
      return updated
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(['restaurant', restaurantId], updated)
      void queryClient.invalidateQueries({ queryKey: ['restaurants'] })
      toast.success('Đã cập nhật thông tin nhà hàng.')
    },
  })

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
