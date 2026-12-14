import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useAppSelector } from '../../../../app/hooks'
import { Modal } from '../../../../components/Modal/Modal'
import { getTakeawayMenu } from '../../takeaway-menu/api/takeawayMenuApi'
import { TakeawayDishDetail } from '../../takeaway-menu/components/TakeawayDishDetail'
import type { useTakeawayCart } from '../hooks/useTakeawayCart'

export function TakeawaySuggestedDish({ restaurantId, itemId, model, onClose }: {
  restaurantId: string
  itemId: string
  model: ReturnType<typeof useTakeawayCart>
  onClose: () => void
}) {
  const navigate = useNavigate()
  const userId = useAppSelector(state => state.auth.session?.user.userId)
  const menu = useQuery({
    queryKey: ['takeaway-menu', userId ?? 'guest', restaurantId, { search: '', categoryId: '' }],
    queryFn: ({ signal }) => getTakeawayMenu(restaurantId, { search: '', categoryId: '' }, signal),
    retry: false,
    staleTime: 30_000,
  })
  const dish = menu.data?.find(item => item.itemId === itemId)
  if (!dish) {
    return (
      <Modal title="Chi tiết món" onClose={onClose}>
        <p className="p-5" role="status">
          {menu.isPending ? 'Đang tải món…' : 'Món hiện chưa khả dụng. Vui lòng tải lại giỏ hàng.'}
        </p>
      </Modal>
    )
  }

  return (
    <TakeawayDishDetail
      dish={dish}
      onClose={() => { if (!model.pending) onClose() }}
      onAdd={async (line) => { if (await model.addItem(line)) onClose() }}
      onRequireLogin={!userId ? () => navigate('/login', {
        state: { from: '/restaurants/' + restaurantId + '/cart' },
      }) : undefined}
      pending={model.pending}
      disabled={!!userId && (!model.cart.data || model.cart.isFetching || model.cart.isError || model.needsReload)}
      cartError={model.error}
      cartLoading={!!userId && model.cart.isFetching}
      onReload={() => void model.reload()}
    />
  )
}
