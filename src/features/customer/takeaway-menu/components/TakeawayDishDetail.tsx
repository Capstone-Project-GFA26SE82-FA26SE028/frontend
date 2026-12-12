import { Modal } from '../../../../components/Modal/Modal'
import { Icon } from '../../../../components/Icon/Icon'
import { formatCurrency } from '../../../../utils/currency'
import type { TakeawayDish, TakeawaySelection } from '../types/types'
import { useState } from 'react'
import { TakeawayDishOptionsForm } from './TakeawayDishOptionsForm'

export function TakeawayDishDetail({
  dish,
  onClose,
  onAdd,
  onRequireLogin,
  pending,
  disabled,
  cartError,
  cartLoading,
  onReload,
}: {
  dish: TakeawayDish
  onClose: () => void
  onAdd: (line: TakeawaySelection) => Promise<void>
  onRequireLogin?: () => void
  pending: boolean
  disabled: boolean
  cartError: string
  cartLoading: boolean
  onReload: () => void
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  return (
    <Modal title="Chi tiết món" onClose={onClose}>
      <div className="space-y-5 p-6">
        <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl bg-mint">
          {dish.imageUrl &&
          /^https?:\/\//i.test(dish.imageUrl) &&
          failedUrl !== dish.imageUrl ? (
            <img
              src={dish.imageUrl}
              alt={dish.itemName}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setFailedUrl(dish.imageUrl)}
              className="h-full w-full object-cover"
            />
          ) : (
            <Icon name="utensils" size={40} className="text-brand/35" />
          )}
        </div>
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
        </div>
        {dish.preparationTimeMinutes !== null && (
          <p className="text-sm text-muted">
            Thời gian chuẩn bị: {dish.preparationTimeMinutes} phút
          </p>
        )}
        {!dish.canOrder && (
          <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
            {dish.unavailableReason || 'Món hiện không khả dụng.'}
          </p>
        )}
        {cartError && (
          <div
            role="alert"
            className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900"
          >
            <p>{cartError}</p>
            <button
              type="button"
              disabled={pending || cartLoading}
              onClick={onReload}
              className="mt-3 font-semibold underline underline-offset-4 disabled:opacity-40"
            >
              {cartLoading ? 'Đang tải…' : 'Tải lại giỏ hàng'}
            </button>
          </div>
        )}
        {!cartError && cartLoading && (
          <p role="status" className="text-sm text-muted">
            Đang tải giỏ hàng…
          </p>
        )}
        <TakeawayDishOptionsForm
          dish={dish}
          pending={pending}
          disabled={disabled}
          onAdd={onAdd}
          onRequireLogin={onRequireLogin}
        />
      </div>
    </Modal>
  )
}
