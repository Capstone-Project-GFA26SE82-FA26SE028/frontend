import { useState } from 'react'
import { Icon } from '../../../../components/Icon/Icon'
import { formatCurrency } from '../../../../utils/currency'
import { TakeawayCartOptionGroupsPicker } from './TakeawayCartOptionGroupsPicker'
import type { TakeawayDish } from '../../takeaway-menu/types/types'
import type { TakeawayCartLine } from '../types/types'

export function TakeawayCartEditForm({
  dish,
  disabled,
  pending,
  onSave,
  initial,
}: {
  dish: TakeawayDish
  disabled: boolean
  pending: boolean
  onSave: (line: TakeawayCartLine) => Promise<void>
  initial: TakeawayCartLine
}) {
  const [selected, setSelected] = useState<Record<string, number>>(() =>
    Object.fromEntries(
      initial.options.map(({ optionId, quantity }) => [optionId, quantity]),
    ),
  )
  const [quantity, setQuantity] = useState(initial.quantity)
  const [note, setNote] = useState(initial.note ?? '')
  const [error, setError] = useState('')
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
          await onSave({
            itemId: dish.itemId,
            quantity,
            note: note.trim() || null,
            options: Object.entries(selected)
              .filter(([, qty]) => qty > 0)
              .map(([optionId, qty]) => ({ optionId, quantity: qty })),
          })
        } catch (err) {
          setError(
            err instanceof Error ? err.message : 'Không thể lưu thay đổi.',
          )
        }
      }}
    >
      <fieldset
        disabled={pending || !dish.canOrder || dish.price === null}
        className="space-y-5 disabled:opacity-60"
      >
        <TakeawayCartOptionGroupsPicker
          groups={dish.optionGroups}
          selected={selected}
          onChange={(updater) => {
            setError('')
            setSelected(updater)
          }}
        />
        <label className="block text-sm font-semibold" htmlFor="takeaway-edit-note">
          Ghi chú cho bếp{' '}
          <span className="font-normal text-muted">(không bắt buộc)</span>
          <textarea
            id="takeaway-edit-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={1000}
            rows={2}
            placeholder="Bạn có yêu cầu gì thêm không?"
            className="field mt-2 resize-none font-normal"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-rose-700">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center rounded-xl border border-stone-200">
            <button
              type="button"
              aria-label="Giảm số lượng"
              disabled={quantity <= 1}
              onClick={() => setQuantity((current) => Math.max(1, current - 1))}
              className="flex size-12 items-center justify-center disabled:opacity-30"
            >
              <Icon name="minus" />
            </button>
            <span className="w-6 text-center font-semibold">{quantity}</span>
            <button
              type="button"
              aria-label="Tăng số lượng"
              disabled={quantity >= 1000}
              onClick={() => setQuantity((current) => Math.min(1000, current + 1))}
              className="flex size-12 items-center justify-center disabled:opacity-30"
            >
              <Icon name="plus" />
            </button>
          </div>
          <button type="submit" disabled={!canSubmit} className="btn-primary grow">
            {pending
              ? 'Đang lưu…'
              : dish.canOrder && dish.price !== null
                ? `Lưu thay đổi - ${formatCurrency(unitPrice * quantity)}`
                : 'Không khả dụng'}
          </button>
        </div>
      </fieldset>
    </form>
  )
}
