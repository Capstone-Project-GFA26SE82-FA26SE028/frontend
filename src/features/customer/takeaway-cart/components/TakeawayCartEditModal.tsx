import { useState } from 'react'
import { formatCurrency } from '../../../../utils/currency'
import { useQuery } from '@tanstack/react-query'
import { Icon } from '../../../../components/Icon/Icon'
import { Modal } from '../../../../components/Modal/Modal'
import { sameTakeawayCartLine } from '../takeawayCartHelpers'
import { TakeawayCartEditForm } from './TakeawayCartEditForm'
import { getTakeawayMenu } from '../../takeaway-menu/api/takeawayMenuApi'
import type { TakeawayCartEditTarget } from '../types/types'
import type { useTakeawayCart } from '../hooks/useTakeawayCart'
export function TakeawayCartEditModal({
  restaurantId,
  editing,
  model,
  blocked,
  onClose,
}: {
  restaurantId: string
  editing: TakeawayCartEditTarget
  model: ReturnType<typeof useTakeawayCart>
  blocked: boolean
  onClose: () => void
}) {
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null)
  const cart = model.cart.data
  const menu = useQuery({
    queryKey: ['takeaway-cart-edit-menu', restaurantId],
    queryFn: ({ signal }) =>
      getTakeawayMenu(restaurantId, { search: '', categoryId: '' }, signal),
    enabled: true,
    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  })
  const dish = menu.data?.find((item) => item.itemId === editing.line.itemId)

  const imageUrl = dish?.imageUrl
  const showImage = imageUrl && /^https?:\/\//i.test(imageUrl) && imageUrl !== failedImageUrl

  return (
    <Modal
      title="Chỉnh sửa món"
      onClose={() => {
        if (!model.pending) onClose()
      }}
    >
      {dish && !menu.isFetching && !menu.isError && (
        <div className="relative grid aspect-[2] w-full place-items-center overflow-hidden bg-mint">
          {showImage ? (
            <img
              src={imageUrl}
              alt={dish.itemName}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="absolute inset-0 size-full object-cover object-center"
              onError={() => setFailedImageUrl(imageUrl)}
            />
          ) : (
            <Icon name="utensils" size={40} className="text-brand/35" />
          )}
        </div>
      )}
      <div className="space-y-5 p-6">
        {menu.isFetching ? (
          <p role="status">Đang tải tùy chọn…</p>
        ) : menu.isError ? (
          <div role="alert">
            <p>Không thể tải tùy chọn món.</p>
            <button
              type="button"
              onClick={() => void menu.refetch()}
              className="mt-3 text-brand underline"
            >
              Thử lại
            </button>
          </div>
        ) : dish ? (
          <>
            <div>
              <p className="eyebrow">{dish.categoryName}</p>
              <h3 className="mt-2 text-2xl font-bold">{dish.itemName}</h3>
              {dish.description && (
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {dish.description}
                </p>
              )}
              <p className="mt-3 text-lg font-semibold text-brand">
                {dish.price === null ? 'Chưa có giá' : formatCurrency(dish.price)}
              </p>
              {(!dish.canOrder || dish.price === null) && (
                <p role="status" className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                  {dish.unavailableReason || 'Món hiện không khả dụng. Bạn có thể xóa món khỏi giỏ.'}
                </p>
              )}
            </div>
            <TakeawayCartEditForm
              dish={dish}
              initial={editing.line}
              pending={model.pending}
              disabled={blocked || cart?.version !== editing.version}
              onSave={async (line) => {
                if (!cart || !cart.items[editing.index]) return
                const nextItems = cart.items.map((item) => ({ ...item }))
                const matchingLine = nextItems.find(
                  (item, index) =>
                    index !== editing.index && sameTakeawayCartLine(item, line),
                )

                if (matchingLine && matchingLine.quantity + line.quantity <= 1000) {
                  matchingLine.quantity += line.quantity
                  nextItems.splice(editing.index, 1)
                } else {
                  nextItems[editing.index] = line
                }

                if (await model.changeItems(nextItems, editing.version))
                  onClose()
              }}
            />
          </>
        ) : (
          <p>Món không còn trong thực đơn. Bạn có thể xóa món khỏi giỏ.</p>
        )}
        {(model.error || cart?.version !== editing.version) && (
          <p role="alert" className="text-sm text-amber-800">
            {model.error ||
              'Giỏ hàng đã thay đổi. Đóng cửa sổ và tải lại giỏ hàng.'}
          </p>
        )}

      </div>
    </Modal>
  )
}
