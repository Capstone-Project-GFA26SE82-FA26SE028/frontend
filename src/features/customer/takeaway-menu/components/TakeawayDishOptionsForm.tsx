import { useState } from 'react'
import { Icon } from '../../../../components/Icon/Icon'
import { formatCurrency } from '../../../../utils/currency'
import { TakeawayMenuOptionGroupsPicker } from './TakeawayMenuOptionGroupsPicker'
import type { TakeawayDish, TakeawaySelection } from '../types/types'

export function TakeawayDishOptionsForm({
  dish,
  disabled,
  pending,
  onAdd,
  onRequireLogin,
  initial,
  submitLabel = 'Thêm vào giỏ mang đi',
}: {
  dish: TakeawayDish
  disabled: boolean
  pending: boolean
  onAdd: (line: TakeawaySelection) => Promise<void>
  onRequireLogin?: () => void
  initial?: TakeawaySelection
  submitLabel?: string
}) {
  const [selected, setSelected] = useState<Record<string, number>>(() =>
    Object.fromEntries(
      initial?.options.map(({ optionId, quantity }) => [optionId, quantity]) ?? [],
    ),
  )
  const [quantity, setQuantity] = useState(initial?.quantity ?? 1)
  const [note, setNote] = useState(initial?.note ?? '')
  const [error, setError] = useState('')
  const safeQuantity =
    Number.isInteger(quantity) && quantity >= 1 && quantity <= 1000
      ? quantity
      : 1
  const optionExtra = dish.optionGroups.reduce(
    (sum, group) =>
      sum +
      group.options.reduce(
        (groupSum, option) =>
          groupSum + option.extraPrice * (selected[option.optionId] ?? 0),
        0,
      ),
    0,
  )
  const unitPrice = (dish.price ?? 0) + optionExtra
  const canSubmit = !disabled && !pending && dish.canOrder && dish.price !== null

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={async (event) => {
        event.preventDefault()
        setError('')
        if (onRequireLogin) {
          onRequireLogin()
          return
        }
        if (disabled || pending) return
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000)
          return setError('Số lượng phải từ 1 đến 1000.')
        if (
          Object.keys(selected).some(
            (id) =>
              !dish.optionGroups.some((group) =>
                group.options.some((option) => option.optionId === id),
              ),
          )
        )
          return setError(
            'Tùy chọn đã thay đổi. Vui lòng đóng và tải lại giỏ hàng.',
          )
        for (const group of dish.optionGroups) {
          const count = group.options.reduce(
            (sum, option) => sum + (selected[option.optionId] ?? 0),
            0,
          )
          if (count < group.minSelection || count > group.maxSelection)
            return setError(
              'Vui lòng chọn từ ' +
                group.minSelection +
                ' đến ' +
                group.maxSelection +
                ' tùy chọn cho ' +
                group.optionGroupName +
                '.',
            )
        }
        if (
          dish.optionGroups.some((group) =>
            group.options.some(
              (option) =>
                selected[option.optionId] > 0 && !option.canSelect,
            ),
          )
        )
          return setError('Tùy chọn đã hết. Vui lòng chọn lại.')
        try {
          await onAdd({
            itemId: dish.itemId,
            quantity,
            note: note.trim() || null,
            options: Object.entries(selected)
              .filter(([, quantity]) => quantity > 0)
              .map(([optionId, quantity]) => ({ optionId, quantity })),
          })
        } catch (error) {
          setError(
            error instanceof Error ? error.message : 'Không thể thêm món.',
          )
        }
      }}
    >
      <fieldset
        disabled={pending || !dish.canOrder || dish.price === null}
        className="space-y-5 disabled:opacity-60"
      >
        <TakeawayMenuOptionGroupsPicker
          groups={dish.optionGroups}
          selected={selected}
          onChange={(updater) => {
            setError('')
            setSelected(updater)
          }}
        />
        <div>
          <label htmlFor="takeaway-note" className="text-sm font-semibold">
            Ghi chú
          </label>
          <textarea
            id="takeaway-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={1000}
            placeholder="Ví dụ: không tiêu, ít cay, để riêng nước sốt…"
            className="field mt-2 min-h-20"
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-semibold">Số lượng</span>
          <div className="flex items-center gap-2 rounded-xl border border-stone-200 p-1">
            <button
              type="button"
              aria-label="Giảm số lượng"
              disabled={safeQuantity <= 1}
              onClick={() => setQuantity(Math.max(1, safeQuantity - 1))}
              className="flex size-10 items-center justify-center rounded-lg hover:bg-emerald-50 disabled:opacity-30"
            >
              <Icon name="minus" size={16} />
            </button>
            <input
              type="number"
              aria-label="Số lượng"
              min={1}
              max={1000}
              value={Number.isNaN(quantity) ? '' : quantity}
              onChange={(event) => {
                const next = event.target.valueAsNumber
                setQuantity(Number.isNaN(next) ? Number.NaN : Math.trunc(next))
              }}
              onBlur={() => {
                if (!Number.isInteger(quantity) || quantity < 1) setQuantity(1)
                else if (quantity > 1000) setQuantity(1000)
              }}
              className="w-14 bg-transparent text-center text-sm font-semibold outline-none"
            />
            <button
              type="button"
              aria-label="Tăng số lượng"
              disabled={safeQuantity >= 1000}
              onClick={() =>
                setQuantity(
                  Number.isNaN(quantity)
                    ? 1
                    : Math.min(1000, safeQuantity + 1),
                )
              }
              className="flex size-10 items-center justify-center rounded-lg hover:bg-emerald-50 disabled:opacity-30"
            >
              <Icon name="plus" size={16} />
            </button>
          </div>
        </div>
        <button
          type="submit"
          disabled={!onRequireLogin && !canSubmit}
          className="btn-primary min-h-12 w-full disabled:opacity-50"
        >
          {pending
            ? 'Đang lưu…'
            : onRequireLogin
              ? 'Đăng nhập để thêm vào giỏ'
              : dish.price !== null
                ? `${submitLabel} - ${formatCurrency(unitPrice * safeQuantity)}`
                : submitLabel}
        </button>
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-rose-700">
          {error}
        </p>
      )}
    </form>
  )
}
