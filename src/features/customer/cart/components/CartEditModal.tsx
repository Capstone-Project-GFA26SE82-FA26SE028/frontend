import type { CartEditTarget } from '../types/types'
import { useState } from 'react'
import { useQuery, useIsMutating } from '@tanstack/react-query'
import { Modal } from '../../../../components/Modal/Modal'
import { Icon } from '../../../../components/Icon/Icon'
import { useCustomerCart } from '../hooks/useCustomerCart'
import { cartError } from '../api/cartApi'
import { formatCurrency } from '../../../../utils/currency'
import { getMenuItem, menuError } from '../../menu/api/menuApi'
import { DishImage } from '../../menu/components/DishImage'
import type { Dish } from '../../menu/types/types'
export function CartEditModal({
  sessionId,
  onClose,
  onSaved,
  editing,
}: {
  sessionId: string
  onClose: () => void
  onSaved: () => void
  editing: CartEditTarget
}) {
  const itemId = editing.line.itemId
  const pending =
    useIsMutating({ mutationKey: ['customer-cart-write', sessionId] }) > 0
  const detail = useQuery({
    queryKey: ['customer-menu-detail', sessionId, itemId],
    queryFn: ({ signal }) => getMenuItem(sessionId, itemId, signal),
    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  })
  return (
    <Modal
      title="Chỉnh sửa món"
      closeLabel="Đóng"
      onClose={() => {
        if (!pending) onClose()
      }}
    >
      {detail.isPending ? (
        <p role="status" className="p-8">
          Đang tải món…
        </p>
      ) : detail.isError ? (
        <div className="space-y-4 p-6">
          <p role="alert" className="text-rose-700">
            {menuError(detail.error)}
          </p>
          <button
            className="btn-secondary"
            onClick={() => void detail.refetch()}
          >
            Thử lại
          </button>
        </div>
      ) : (
        <CartEditForm
          key={itemId + ':' + detail.dataUpdatedAt}
          dish={detail.data}
          sessionId={sessionId}
          onClose={onClose}
          onSaved={onSaved}
          refreshing={detail.isFetching}
          editing={editing}
        />
      )}
    </Modal>
  )
}
function CartEditForm({
  dish,
  sessionId,
  onClose,
  onSaved,
  refreshing,
  editing,
}: {
  dish: Dish
  sessionId: string
  onClose: () => void
  onSaved: () => void
  refreshing: boolean
  editing: CartEditTarget
}) {
  const [quantity, setQuantity] = useState(editing.line.quantity ?? 1)
  const [note, setNote] = useState(editing.line.note || '')
  const [selected, setSelected] = useState<Record<string, number>>(() =>
    Object.fromEntries(
      editing.line.options.map(({ optionId, quantity }) => [optionId, quantity]),
    ),
  )
  const removedOptions = editing.line.options.some(
    (saved) =>
      !dish.optionGroups.some((group) =>
        group.options.some((option) => option.optionId === saved.optionId),
      ),
  )
  const [error, setError] = useState('')
  const cart = useCustomerCart()
  const cartProblem = cart.cart.isError
    ? cart.cart.error
    : cart.mutation.isError
      ? cart.mutation.error
      : null
  const displayedError = cartProblem ? cartError(cartProblem) : error
  const selectedOptions = dish.optionGroups.flatMap((group) =>
    group.options
      .map((option) => ({ ...option, quantity: selected[option.optionId] ?? 0 }))
      .filter((option) => option.quantity > 0),
  )
  const unitPrice =
    (dish.price ?? 0) +
    selectedOptions.reduce((sum, option) => sum + option.extraPrice * option.quantity, 0)
  const invalidGroup = dish.optionGroups.find((group) => {
    const count = group.options.reduce(
      (sum, option) => sum + (selected[option.optionId] ?? 0),
      0,
    )
    return count < group.minSelection || count > group.maxSelection ||
      group.options.some((option) => !option.canSelect && selected[option.optionId] > 0)
  })
  const available = dish.canOrder && dish.price !== null
  async function save() {
    if (!available || refreshing || cart.pending) return
    if (cart.table?.tableSessionId !== sessionId) {
      setError('Your table session changed. Scan your table QR again.')
      return
    }
    if (invalidGroup) {
      setError(
        'Please check your choices for ' + invalidGroup.optionGroupName + '.',
      )
      return
    }
    setError('')
    try {
      const line = {
        itemId: dish.itemId,
        quantity,
        note: note.trim() || null,
        options: selectedOptions.map((option) => ({
          optionId: option.optionId,
          quantity: option.quantity,
        })),
      }
      await cart.save({
        kind: 'edit',
        index: editing.index,
        version: editing.version,
        line,
      })
      onSaved()
      onClose()
    } catch (error) {
      setError(cartError(error))
    }
  }

  return (
    <>
      <DishImage
        src={dish.imageUrl}
        name={dish.itemName}
        className="aspect-[2] w-full"
      />
      <div className="space-y-5 p-6">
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
          {!available && (
            <p
              role="status"
              className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800"
            >
              {dish.unavailableReason || 'Món này hiện không phục vụ.'}
            </p>
          )}
        </div>
        {removedOptions && (
          <p
            role="status"
            className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800"
          >
            Một số tùy chọn cũ không còn trong thực đơn và sẽ bị xóa khi bạn
            lưu.
          </p>
        )}
        {dish.optionGroups.map((g) => (
          <fieldset key={g.optionGroupId}>
            <legend className="font-semibold">{g.optionGroupName}</legend>
            <div className="mt-3 space-y-2">
              {g.options.map((o) => {
                const count = selected[o.optionId] ?? 0
                const total = g.options.reduce(
                  (sum, option) => sum + (selected[option.optionId] ?? 0),
                  0,
                )
                function changeCount(quantity: number) {
                  setError('')
                  setSelected((previous) => ({ ...previous, [o.optionId]: quantity }))
                }
                return (
                  <div
                    key={o.optionId}
                    className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 text-sm ${count ? 'border-brand bg-mint' : 'border-stone-200'}`}
                  >
                    {g.maxSelection === 1 && count <= 1 && (
                      <input
                        type="checkbox"
                        aria-label={o.optionName}
                        className="accent-brand"
                        checked={count > 0}
                        disabled={!o.canSelect && count === 0}
                        onChange={() => {
                          if (count) return changeCount(0)
                          setError('')
                          const cleared = Object.fromEntries(
                            g.options.map((option) => [option.optionId, 0]),
                          )
                          setSelected((previous) => ({ ...previous, ...cleared, [o.optionId]: 1 }))
                        }}
                      />
                    )}
                    <span className="min-w-0 flex-1">
                      {o.optionName}
                      {!o.canSelect && <span className="block text-xs text-muted">Không khả dụng</span>}
                    </span>
                    <span className="shrink-0">
                      {o.extraPrice > 0 ? '+' + formatCurrency(o.extraPrice) : 'Đã bao gồm'}
                    </span>
                    {(g.maxSelection !== 1 || count > 1) && (
                      <div className="ml-auto flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          aria-label={`Giảm ${o.optionName}`}
                          disabled={count === 0}
                          onClick={() => changeCount(count - 1)}
                          className="size-9 rounded-lg hover:bg-emerald-50 disabled:opacity-30"
                        >
                          −
                        </button>
                        <span className="min-w-5 text-center tabular-nums">{count}</span>
                        <button
                          type="button"
                          aria-label={`Tăng ${o.optionName}`}
                          disabled={!o.canSelect || total >= g.maxSelection || count >= 1000}
                          onClick={() => changeCount(count + 1)}
                          className="size-9 rounded-lg hover:bg-emerald-50 disabled:opacity-30"
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </fieldset>
        ))}
        <label className="block text-sm font-semibold" htmlFor="dish-note">
          Ghi chú cho bếp{' '}
          <span className="font-normal text-muted">(không bắt buộc)</span>
          <textarea
            id="dish-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={300}
            rows={2}
            placeholder="Bạn có yêu cầu gì thêm không?"
            className="field mt-2 resize-none font-normal"
          />
        </label>
        {displayedError && (
          <p role="alert" className="text-sm text-rose-700">
            {displayedError}
          </p>
        )}
        {cartProblem && (
          <button
            className="text-sm font-semibold text-brand underline"
            disabled={cart.pending || cart.cart.isFetching}
            onClick={() => {
              void cart.reload().then((ok) => {
                if (ok) {
                  setError('')
                  onClose()
                }
              })
            }}
          >
            Tải lại giỏ hàng
          </button>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center rounded-xl border border-stone-200">
            <button
              aria-label="Giảm số lượng"
              disabled={quantity === 1 || cart.pending}
              onClick={() => setQuantity((q) => q - 1)}
              className="flex size-12 items-center justify-center"
            >
              <Icon name="minus" />
            </button>
            <span className="w-6 text-center font-semibold">{quantity}</span>
            <button
              aria-label="Tăng số lượng"
              disabled={quantity >= 1000 || cart.pending}
              onClick={() => setQuantity((q) => q + 1)}
              className="flex size-12 items-center justify-center"
            >
              <Icon name="plus" />
            </button>
          </div>
          <button
            disabled={
              !available ||
              refreshing ||
              cart.pending ||
              cart.cart.isPending ||
              cart.cart.isFetching ||
              !!cartProblem
            }
            className="btn-primary grow"
            onClick={() => void save()}
          >
            {cart.pending
              ? 'Đang lưu…'
              : available
                ? 'Lưu thay đổi - ' + formatCurrency(unitPrice * quantity)
                : 'Không khả dụng'}
          </button>
        </div>
      </div>
    </>
  )
}
