import { Link, useSearchParams } from 'react-router-dom'

import { PageHeading } from '../../../../components/PageHeading/PageHeading'
import { Panel } from '../../../../components/Panel/Panel'
import { formatCurrency } from '../../../../utils/currency'
import { catalogError } from '../api/catalogApi'
import { IngredientTabs } from '../components/IngredientTabs'
import { QueryState } from '../components/QueryState'
import { tableClass } from '../constants/styles'
import { useIngredientChoices } from '../hooks/useIngredients'
import { useItemChoices } from '../hooks/useItemChoices'
import { useCurrentItemPrice, useEstimatedCost, useRecipes } from '../hooks/useRecipes'
import { dateLabel } from '../utils/price'
import { activeRecipe } from '../utils/recipe'

const qtyFmt = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 4 })
const pctFmt = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 })

export function FoodCostPage() {
  const [params, setParams] = useSearchParams()
  const itemId = params.get('itemId') || ''
  const items = useItemChoices()
  const ingredients = useIngredientChoices()
  const recipes = useRecipes(itemId)
  const recipe = activeRecipe(recipes.data || [])
  const estimated = useEstimatedCost(itemId, Boolean(recipe))
  const priceQuery = useCurrentItemPrice(itemId)

  const costByIngredient = new Map(
    (estimated.data?.ingredients ?? []).map((line) => [line.ingredientRef, line]),
  )
  const ingredientList = recipe?.ingredients ?? []
  const pricedLines = ingredientList.filter((line) => {
    const costLine = costByIngredient.get(line.ingredientRef)
    return costLine?.estimatedCost != null
  })
  const missingLines = ingredientList.filter((line) => {
    const costLine = costByIngredient.get(line.ingredientRef)
    return !costLine || costLine.weightedUnitCost == null
  })
  const partialTotal = pricedLines.reduce((sum, line) => {
    const cost = costByIngredient.get(line.ingredientRef)?.estimatedCost ?? 0
    return sum + cost
  }, 0)

  const isComplete = Boolean(estimated.data?.isComplete && estimated.data.estimatedCostPerPortion != null)
  const portionCost = isComplete ? estimated.data!.estimatedCostPerPortion! : null
  const sellingPrice = priceQuery.data?.hasValidStandardPrice ? priceQuery.data.amount : null
  const foodCostPercent =
    portionCost != null && sellingPrice != null && sellingPrice > 0
      ? (portionCost / sellingPrice) * 100
      : null
  const grossMargin =
    portionCost != null && sellingPrice != null ? sellingPrice - portionCost : null

  return (
    <>
      <PageHeading
        eyebrow="Nguyên liệu và giá vốn"
        title="Giá vốn món ăn"
        description="Tính giá vốn ước tính cho một phần món ăn dựa trên công thức hiệu lực và đơn giá bình quân trong kho."
      />
      <IngredientTabs />
      <Panel className="mb-5 p-4">
        <QueryState
          pending={items.isPending}
          error={items.error}
          retry={() => void items.refetch()}
        >
          <label className="block space-y-2 text-sm font-medium">
            Món ăn
            <select
              aria-label="Món ăn cần tính giá vốn"
              value={itemId}
              onChange={(event) =>
                setParams(
                  event.target.value ? { itemId: event.target.value } : {},
                )
              }
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="">Chọn món ăn</option>
              {items.data?.map((item) => (
                <option key={item.itemId} value={item.itemId}>
                  {item.itemName}
                </option>
              ))}
            </select>
          </label>
        </QueryState>
      </Panel>
      {!itemId ? (
        <Panel className="p-12 text-center text-sm text-slate-500">
          Chọn món ăn để xem chi phí nguyên liệu.
        </Panel>
      ) : (
        <QueryState
          pending={recipes.isPending || ingredients.isPending || (Boolean(recipe) && estimated.isPending)}
          error={recipes.error || ingredients.error}
          retry={() => {
            void recipes.refetch()
            void ingredients.refetch()
            if (recipe) void estimated.refetch()
          }}
        >
          <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Panel className="p-5">
              <p className="text-sm text-slate-500">Giá vốn / phần</p>
              <p className={`mt-2 text-2xl font-bold ${portionCost != null ? 'text-emerald-800' : 'text-slate-700'}`}>
                {portionCost != null
                  ? formatCurrency(portionCost)
                  : pricedLines.length > 0
                    ? `~${formatCurrency(partialTotal)}`
                    : 'Chưa có dữ liệu'}
              </p>
              <p className={`mt-2 text-xs ${portionCost != null ? 'text-emerald-700' : 'text-amber-700'}`}>
                {!recipe
                  ? 'Cần có một công thức đang hiệu lực'
                  : estimated.isError
                    ? 'Không tải được đơn giá từ kho'
                    : portionCost != null
                      ? 'Đủ đơn giá bình quân tất cả nguyên liệu'
                      : `Còn thiếu đơn giá của ${missingLines.length}/${ingredientList.length} nguyên liệu`}
              </p>
            </Panel>

            <Panel className="p-5">
              <p className="text-sm text-slate-500">Giá bán (Tại bàn)</p>
              <p className="mt-2 text-2xl font-bold text-slate-800">
                {sellingPrice != null ? formatCurrency(sellingPrice) : 'Chưa thiết lập'}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                {foodCostPercent != null && grossMargin != null
                  ? `Giá vốn chiếm ${pctFmt.format(foodCostPercent)}% · Lãi gộp ${formatCurrency(grossMargin)}`
                  : 'Dùng để đối chiếu tỷ lệ giá vốn / giá bán'}
              </p>
            </Panel>

            <Panel className="p-5">
              <p className="text-sm text-slate-500">Công thức đang hiệu lực</p>
              <p className="mt-2 text-2xl font-bold">
                {recipe ? `Phiên bản ${recipe.version}` : 'Chưa có dữ liệu'}
              </p>
              <p className="mt-2 text-xs text-slate-400">
                {recipe
                  ? `Có hiệu lực từ ${dateLabel(recipe.effectiveFrom)}`
                  : 'Kiểm tra lịch công thức'}
              </p>
            </Panel>

            <Panel className="p-5">
              <p className="text-sm text-slate-500">Độ phủ đơn giá kho</p>
              <p className="mt-2 text-2xl font-bold">
                {recipe ? `${pricedLines.length} / ${ingredientList.length}` : '—'}
              </p>
              <p className="mt-2 text-xs text-slate-400">
                Nguyên liệu có đơn giá bình quân hợp lệ
              </p>
            </Panel>
          </div>

          {!recipe ? (
            <div
              role="status"
              className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900"
            >
              Chưa xác định được một công thức đang hiệu lực cho món này. Tạo hoặc kiểm tra lịch công thức trước khi tính giá vốn.
            </div>
          ) : estimated.isError ? (
            <div
              role="alert"
              className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
            >
              <span>{catalogError(estimated.error)}</span>
              <button
                type="button"
                className="font-semibold underline"
                onClick={() => void estimated.refetch()}
              >
                Thử lại
              </button>
            </div>
          ) : isComplete ? (
            <div
              role="status"
              className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-900"
            >
              Giá vốn ước tính được tính từ định mức công thức hiện hành nhân với đơn giá bình quân gia quyền của tồn kho khả dụng.
            </div>
          ) : (
            <div
              role="status"
              className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900"
            >
              Chưa đủ đơn giá bình quân cho toàn bộ nguyên liệu ({missingLines.map((line) => ingredients.data?.find((i) => i.ingredientId === line.ingredientRef)?.ingredientName || line.ingredientRef).join(', ')}). Giá còn thiếu không được tính là 0 đ — hãy nhập phiếu nhập kho có đơn giá cho các nguyên liệu này.
            </div>
          )}

          {recipe && (
            <Panel>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
                <div>
                  <h2 className="font-semibold">Chi tiết chi phí nguyên liệu</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Chi phí từng dòng = Định mức đơn vị cơ sở × Đơn giá bình quân gia quyền từ tồn kho.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={estimated.isFetching}
                  onClick={() => void estimated.refetch()}
                  className="btn-secondary min-h-9 px-3 py-1.5 text-xs"
                >
                  {estimated.isFetching ? 'Đang cập nhật…' : 'Tính lại'}
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className={tableClass}>
                  <thead className="bg-slate-50">
                    <tr>
                      <th>Nguyên liệu</th>
                      <th>Định mức / phần</th>
                      <th>Tồn khả dụng</th>
                      <th>Đơn giá bình quân</th>
                      <th className="text-right">Chi phí nguyên liệu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recipe.ingredients.map((line) => {
                      const ingredient = ingredients.data?.find(
                        (i) => i.ingredientId === line.ingredientRef,
                      )
                      const costLine = costByIngredient.get(line.ingredientRef)
                      const baseQty = costLine?.baseQuantity ?? line.baseQuantitySnapshot
                      const unit = ingredient?.baseUnit || ''
                      const availableQty = costLine?.availableBaseQuantity
                      const insufficient = availableQty != null && availableQty < baseQty

                      return (
                        <tr key={line.ingredientRef}>
                          <td>
                            <span className="font-medium text-slate-800">
                              {ingredient?.ingredientName || line.ingredientRef}
                            </span>
                            {ingredient?.ingredientCode && (
                              <span className="ml-2 font-mono text-xs text-slate-400">
                                {ingredient.ingredientCode}
                              </span>
                            )}
                          </td>
                          <td className="tabular-nums">
                            {qtyFmt.format(baseQty)} {unit}
                          </td>
                          <td className={`tabular-nums ${insufficient ? 'font-medium text-amber-700' : 'text-slate-600'}`}>
                            {availableQty != null ? `${qtyFmt.format(availableQty)} ${unit}` : '—'}
                          </td>
                          <td className={costLine?.weightedUnitCost != null ? 'tabular-nums text-slate-700' : 'text-amber-700'}>
                            {costLine?.weightedUnitCost != null
                              ? `${formatCurrency(costLine.weightedUnitCost)}${unit ? ` / ${unit}` : ''}`
                              : 'Chưa có dữ liệu'}
                          </td>
                          <td className={`text-right font-medium tabular-nums ${costLine?.estimatedCost != null ? 'text-slate-800' : 'text-slate-400'}`}>
                            {costLine?.estimatedCost != null ? formatCurrency(costLine.estimatedCost) : '—'}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                  {(portionCost != null || pricedLines.length > 0) && (
                    <tfoot className="border-t border-slate-200 bg-slate-50/70">
                      <tr>
                        <td colSpan={4} className="font-semibold text-slate-700">
                          {portionCost != null
                            ? 'Tổng giá vốn ước tính / phần'
                            : 'Tổng tạm tính (chưa đủ tất cả nguyên liệu)'}
                        </td>
                        <td className="text-right text-base font-bold tabular-nums text-emerald-800">
                          {formatCurrency(portionCost ?? partialTotal)}
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </Panel>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to={`/manager/recipes?itemId=${itemId}`}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50"
            >
              Quản lý công thức
            </Link>
            <Link
              to="/manager/stock"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50"
            >
              Xem tồn kho
            </Link>
          </div>
        </QueryState>
      )}
    </>
  )
}
