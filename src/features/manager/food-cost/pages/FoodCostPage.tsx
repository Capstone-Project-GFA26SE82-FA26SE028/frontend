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
const unitCostFmt = new Intl.NumberFormat('vi-VN', {
  style: 'currency', currency: 'VND', maximumFractionDigits: 4,
})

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
    return !costLine || costLine.estimatedCost == null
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
        description="Xem tiền nguyên liệu cần để làm một phần món ăn và so sánh với giá bán cho khách."
      />
      <IngredientTabs />
      <Panel className="mb-5 border-emerald-100 bg-emerald-50/50 p-5">
        <h2 className="font-semibold text-emerald-900">Giá vốn món ăn là gì?</h2>
        <p className="mt-2 text-sm leading-6 text-slate-700">
          Là tổng tiền nguyên liệu để làm <strong>một phần món ăn</strong>, ước tính theo công thức và giá nhập bình quân của các lô còn sử dụng được trong kho.
          {' '}<strong>Giá bán</strong> là số tiền khách trả cho món đó.
        </p>
        <p className="mt-2 text-xs leading-5 text-slate-500">Ví dụ: nguyên liệu hết 10.000 đ, bán cho khách 28.000 đ thì giá vốn là 10.000 đ/phần. Chưa bao gồm nhân công, điện nước và các chi phí vận hành khác.</p>
      </Panel>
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
              <p className="text-sm text-slate-500">Giá vốn của 1 phần món ăn</p>
              <p className={`mt-2 text-2xl font-bold ${portionCost != null ? 'text-emerald-800' : 'text-slate-700'}`}>
                {portionCost != null
                  ? formatCurrency(portionCost)
                  : 'Chưa tính được'}
              </p>
              <p className={`mt-2 text-xs ${portionCost != null ? 'text-emerald-700' : 'text-amber-700'}`}>
                {!recipe
                  ? 'Cần có một công thức đang hiệu lực'
                  : estimated.isError
                    ? 'Không tải được chi phí nguyên liệu. Hãy thử lại bên dưới.'
                    : portionCost != null
                      ? 'Tiền nguyên liệu ước tính để làm 1 phần món này'
                      : `Thiếu chi phí của ${missingLines.length}/${ingredientList.length} nguyên liệu trong công thức`}
              </p>
            </Panel>

            <Panel className="p-5">
              <p className="text-sm text-slate-500">Giá bán cho khách / phần (tại bàn)</p>
              <p className="mt-2 text-2xl font-bold text-slate-800">
                {priceQuery.isPending ? 'Đang tải…' : priceQuery.isError ? 'Không tải được' : sellingPrice != null ? formatCurrency(sellingPrice) : 'Chưa thiết lập'}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                {foodCostPercent != null && grossMargin != null
                  ? `Nguyên liệu chiếm ${pctFmt.format(foodCostPercent)}% giá bán · Chênh lệch ${formatCurrency(grossMargin)}`
                  : 'Số tiền khách trả cho 1 phần món này'}
              </p>
              {priceQuery.isError && <button className="mt-2 text-xs font-semibold text-emerald-700 underline" onClick={() => void priceQuery.refetch()}>Tải lại giá bán</button>}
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
              <p className="text-sm text-slate-500">Nguyên liệu đã tính được chi phí</p>
              <p className="mt-2 text-2xl font-bold">
                {recipe && !estimated.isError ? `${pricedLines.length} / ${ingredientList.length}` : '—'}
              </p>
              <p className="mt-2 text-xs text-slate-400">
                {estimated.isError ? 'Chưa kiểm tra được giá nhập trong kho' : 'Cần đủ chi phí của tất cả nguyên liệu để tính giá vốn món'}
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
              Làm 1 phần món này cần khoảng <strong>{formatCurrency(portionCost!)}</strong> tiền nguyên liệu. Số tiền được tính bằng cách cộng chi phí của từng nguyên liệu trong bảng bên dưới. Chênh lệch với giá bán chưa trừ chi phí vận hành.
            </div>
          ) : (
            <div
              role="status"
              className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900"
            >
              <p className="font-semibold">Chưa đủ thông tin để tính giá vốn của món này</p>
              <p className="mt-1">Nguyên liệu chưa tính được chi phí: <strong>{missingLines.map((line) => ingredients.data?.find((i) => i.ingredientId === line.ingredientRef)?.ingredientName || line.ingredientRef).join(', ') || 'Kiểm tra định lượng trong công thức'}.</strong></p>
              <p className="mt-1">Có hàng trong kho chưa có nghĩa là đã có giá nhập. Hãy nhờ nhân viên kho kiểm tra các lô còn sử dụng được, thông tin giá nhập và phiếu nhập đã xác nhận; nếu nhập hàng mới, cần ghi đủ số lượng và số tiền nhập.</p>
              <p className="mt-1">Sau khi cập nhật, bấm <strong>Tính lại</strong>. Chỉ khi đủ chi phí nguyên liệu, hệ thống mới hiển thị tổng giá vốn của món.</p>
              <Link to="/manager/stock-history" className="mt-2 inline-block font-semibold text-amber-900 underline underline-offset-4">Kiểm tra lô hàng và giá nhập</Link>
            </div>
          )}

          {recipe && (
            <Panel>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
                <div>
                  <h2 className="font-semibold">Tiền nguyên liệu để làm 1 phần món ăn</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Tiền của mỗi nguyên liệu = Lượng dùng cho 1 phần × Giá nhập bình quân. Cộng các dòng để ra giá vốn món ăn.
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
                      <th>Lượng dùng / phần</th>
                      <th>Lượng còn dùng được trong kho</th>
                      <th>Giá nhập bình quân / đơn vị</th>
                      <th className="text-right">Tiền nguyên liệu / phần</th>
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
                              ? `${unitCostFmt.format(costLine.weightedUnitCost)}${unit ? ` / ${unit}` : ''}`
                              : estimated.isError ? 'Không tải được giá nhập' : 'Chưa xác định được giá nhập'}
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
                            : 'Mới tính được một phần chi phí — chưa phải giá vốn cả món'}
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
