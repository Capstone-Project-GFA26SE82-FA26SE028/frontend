import { formatCurrency } from '../../../../utils/currency'

export type OptionGroupItem = {
  optionId: string
  optionName: string
  extraPrice: number
  canSelect: boolean
}

export type OptionGroupModel = {
  optionGroupId: string
  optionGroupName: string
  minSelection: number
  maxSelection: number
  options: OptionGroupItem[]
}

function selectionHint(minSelection: number, maxSelection: number) {
  if (minSelection === 0) {
    return `Không bắt buộc · Chọn tối đa ${maxSelection}`
  }

  if (minSelection === maxSelection) {
    return `Bắt buộc · Chọn ${minSelection}`
  }

  return `Bắt buộc · Chọn ${minSelection}–${maxSelection}`
}

export function CartOptionGroupsPicker({
  groups,
  selected,
  onChange,
}: {
  groups: OptionGroupModel[]
  selected: Record<string, number>
  onChange: (
    updater: (prev: Record<string, number>) => Record<string, number>,
  ) => void
}) {
  return (
    <>
      {groups.map((g) => {
        const total = g.options.reduce(
          (sum, option) => sum + (selected[option.optionId] ?? 0),
          0,
        )
        const singleChoice = g.maxSelection === 1

        return (
          <fieldset
            key={g.optionGroupId}
            className="rounded-2xl border border-stone-200 p-4"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <legend className="font-semibold text-ink">
                {g.optionGroupName}
              </legend>
              <span className="text-xs font-medium text-muted">
                {selectionHint(g.minSelection, g.maxSelection)}
              </span>
            </div>
            <div className="mt-3 space-y-2">
              {g.options.map((o) => {
                const count = selected[o.optionId] ?? 0
                const setCount = (quantity: number) =>
                  onChange((prev) => ({ ...prev, [o.optionId]: quantity }))

                if (singleChoice && count <= 1) {
                  const isDisabled = !o.canSelect && count === 0
                  const selectSingle = () => {
                    if (isDisabled) return
                    if (count > 0 && g.minSelection === 0) {
                      setCount(0)
                      return
                    }
                    const cleared = Object.fromEntries(
                      g.options.map((option) => [option.optionId, 0]),
                    )
                    onChange((prev) => ({
                      ...prev,
                      ...cleared,
                      [o.optionId]: 1,
                    }))
                  }

                  return (
                    <label
                      key={o.optionId}
                      className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
                        count > 0
                          ? 'border-brand bg-mint font-medium'
                          : 'border-stone-200 hover:bg-stone-50'
                      } ${isDisabled ? 'cursor-not-allowed opacity-50' : ''}`}
                    >
                      <input
                        type={g.minSelection === 1 ? 'radio' : 'checkbox'}
                        name={
                          g.minSelection === 1
                            ? `option-group-${g.optionGroupId}`
                            : undefined
                        }
                        aria-label={o.optionName}
                        className="size-4.5 shrink-0 accent-brand"
                        checked={count > 0}
                        disabled={isDisabled}
                        onChange={selectSingle}
                      />
                      <span className="min-w-0 flex-1">
                        {o.optionName}
                        {!o.canSelect && (
                          <span className="block text-xs text-muted">
                            Không khả dụng
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 font-medium">
                        {o.extraPrice > 0
                          ? '+' + formatCurrency(o.extraPrice)
                          : 'Đã bao gồm'}
                      </span>
                    </label>
                  )
                }

                const canIncrease =
                  o.canSelect && total < g.maxSelection && count < 1000

                return (
                  <div
                    key={o.optionId}
                    className={`flex min-h-12 flex-wrap items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
                      count > 0
                        ? 'border-brand bg-mint font-medium'
                        : 'border-stone-200'
                    }`}
                  >
                    <button
                      type="button"
                      disabled={!canIncrease && count === 0}
                      onClick={() => {
                        if (count === 0 && canIncrease) setCount(1)
                        else if (count > 0) setCount(count - 1)
                      }}
                      className="min-w-0 flex-1 text-left disabled:opacity-50"
                    >
                      <span>{o.optionName}</span>
                      {!o.canSelect && (
                        <span className="block text-xs text-muted">
                          Không khả dụng
                        </span>
                      )}
                    </button>
                    <span className="shrink-0 font-medium">
                      {o.extraPrice > 0
                        ? '+' + formatCurrency(o.extraPrice)
                        : 'Đã bao gồm'}
                    </span>
                    <div className="ml-auto flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`Giảm ${o.optionName}`}
                        disabled={count === 0}
                        onClick={() => setCount(count - 1)}
                        className="flex size-10 items-center justify-center rounded-xl border border-stone-200 bg-white font-bold hover:bg-emerald-50 disabled:opacity-30"
                      >
                        −
                      </button>
                      <span className="min-w-6 text-center font-semibold tabular-nums">
                        {count}
                      </span>
                      <button
                        type="button"
                        aria-label={`Tăng ${o.optionName}`}
                        disabled={!canIncrease}
                        onClick={() => setCount(count + 1)}
                        className="flex size-10 items-center justify-center rounded-xl border border-stone-200 bg-white font-bold hover:bg-emerald-50 disabled:opacity-30"
                      >
                        +
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </fieldset>
        )
      })}
    </>
  )
}
