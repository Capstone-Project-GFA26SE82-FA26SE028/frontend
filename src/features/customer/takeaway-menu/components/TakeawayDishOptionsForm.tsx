import { useState } from 'react'
import { Icon } from '../../../../components/Icon/Icon'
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
        disabled={disabled || pending || !dish.canOrder || dish.price === null}
        className="space-y-5 disabled:opacity-60"
      >
        {dish.optionGroups.map((g) => (
          <section
            key={g.optionGroupId}
            className="rounded-2xl border border-stone-200 p-4"
          >
            <h3 className="font-semibold">{g.optionGroupName}</h3>
            {g.minSelection > 0 && (
              <p className="mt-1 text-xs text-muted">
                Chọn từ {g.minSelection} đến {g.maxSelection}
              </p>
            )}
            <div className="mt-2 space-y-2">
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
                      {o.extraPrice > 0 ? '+' + o.extraPrice.toLocaleString('vi-VN') + ' đ' : 'Đã bao gồm'}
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
          </section>
        ))}
        <div>
          <label htmlFor="takeaway-note" className="text-sm font-semibold">
            Ghi chú
          </label>
          <textarea
            id="takeaway-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={1000}
            placeholder="Ghi chú cho phục vụ"
            className="field mt-2 min-h-20"
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-semibold">Số lượng</span>
          <div className="flex items-center gap-2 rounded-xl border border-stone-200 p-1">
            <button
              type="button"
              aria-label="Giảm số lượng"
              disabled={quantity <= 1}
              onClick={() => setQuantity(quantity - 1)}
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
              onChange={(event) => setQuantity(event.target.valueAsNumber)}
              className="w-14 bg-transparent text-center text-sm font-semibold outline-none"
            />
            <button
              type="button"
              aria-label="Tăng số lượng"
              disabled={quantity >= 1000 || Number.isNaN(quantity)}
              onClick={() => setQuantity(quantity + 1)}
              className="flex size-10 items-center justify-center rounded-lg hover:bg-emerald-50 disabled:opacity-30"
            >
              <Icon name="plus" size={16} />
            </button>
          </div>
        </div>
        <button type="submit" className="btn-primary min-h-12 w-full">
          {pending
            ? 'Đang lưu…'
            : onRequireLogin
              ? 'Đăng nhập để thêm vào giỏ'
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
