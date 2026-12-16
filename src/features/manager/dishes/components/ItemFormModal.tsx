import { useState } from 'react'
import { useIngredientChoices } from '../../recipes/hooks/useIngredients'
import { useDishDescription } from '../hooks/useDishDescription'
import { Modal } from '../../../../components/Modal/Modal'

import { Field } from '../../../../components/Field/Field'
import { useCatalogMutation } from '../hooks/useCatalogMutation'
import { useCategoryChoices } from '../hooks/useCategoryChoices'
import { useItemImageUpload } from '../hooks/useItemImageUpload'
import type { Item } from '../types/catalog'
import { FormActions } from './FormActions'
import { ItemImagePicker } from './ItemImagePicker'
import { QueryState } from './QueryState'

export function ItemFormModal({
  item,
  onClose,
}: {
  item?: Item
  onClose: () => void
}) {
  const [description, setDescription] = useState(item?.description ?? '')
  const generate = useDishDescription(setDescription)
  const ingredients = useIngredientChoices()
  const categories = useCategoryChoices()
  const mutation = useCatalogMutation(onClose)
  const image = useItemImageUpload(item?.imageUrl)
  const pending = mutation.isPending || image.isPending

  return (
    <Modal
      closeLabel="Đóng"
      title={item ? 'Sửa món ăn' : 'Thêm món ăn'}
      onClose={() => {
        if (!pending) onClose()
      }}
    >
      <form
        className="space-y-4 p-6"
        onSubmit={(event) => {
          event.preventDefault()
          if (pending || image.error || !categories.data) return
          const data = new FormData(event.currentTarget)
          const rawPrep = String(data.get('preparationTimeMinutes') ?? '').trim()
          const preparationTimeMinutes = rawPrep
            ? Number(rawPrep)
            : item
              ? 0
              : null
          mutation.mutate({
            method: item ? 'put' : 'post',
            path: item ? `/items/${item.itemId}` : '/items',
            body: {
              itemName: String(data.get('name')).trim(),
              categoryId: data.get('category'),
              description: String(data.get('description')).trim() || null,
              imageUrl: image.imageUrl,
              preparationTimeMinutes,
              ...(item ? { version: item.version } : {}),
            },
          })
        }}
      >
        <fieldset className="min-w-0 space-y-4" disabled={mutation.isPending}>
          <Field label="Tên món *">
            <input
              name="name"
              required
              autoFocus
              maxLength={255}
              defaultValue={item?.itemName}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
          </Field>
          <QueryState
            pending={categories.isPending}
            error={categories.error}
            retry={() => void categories.refetch()}
          >
            <Field label="Danh mục *">
              <select
                name="category"
                required
                defaultValue={item?.categoryId || ''}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              >
                <option value="" disabled>
                  Chọn danh mục
                </option>
                {categories.data
                  ?.filter(
                    (category) =>
                      category.isActive ||
                      category.categoryId === item?.categoryId,
                  )
                  .map((category) => (
                    <option
                      key={category.categoryId}
                      value={category.categoryId}
                    >
                      {category.categoryName}
                      {!category.isActive ? ' (ngừng hoạt động)' : ''}
                    </option>
                  ))}
              </select>
            </Field>
          </QueryState>
          <Field label="Thời gian chế biến (phút)">
            <input
              name="preparationTimeMinutes"
              type="number"
              min={1}
              max={240}
              step={1}
              placeholder="Ví dụ: 10 (để trống nếu dùng ngưỡng mặc định)"
              defaultValue={
                item?.preparationTimeMinutes && item.preparationTimeMinutes > 0
                  ? item.preparationTimeMinutes
                  : ''
              }
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
          </Field>
          <Field label="Mô tả">
            <textarea
              name="description"
              maxLength={2000}
              rows={3}
              value={description}
              onChange={event => setDescription(event.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
          </Field>
          <div className="space-y-2">
            <details className="text-sm text-slate-600">
              <summary className="cursor-pointer">Thêm nguyên liệu và ghi chú cho AI</summary>
              <div className="mt-2 space-y-2">
                <fieldset className="min-w-0">
                  <legend>Nguyên liệu</legend>
                  <div className="mt-1 max-h-36 space-y-1 overflow-y-auto rounded-lg border border-slate-200 bg-white p-2">
                    {ingredients.data?.map(ingredient => (
                      <label key={ingredient.ingredientId}
                        className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 hover:bg-emerald-50">
                        <input type="checkbox" name="aiIngredients" value={ingredient.ingredientName}
                          className="size-4 shrink-0 accent-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700" />
                        <span>{ingredient.ingredientName}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                {ingredients.isError && <p role="status">Chưa tải được danh sách nguyên liệu.</p>}
                <label className="block">
                  Ghi chú cho AI
                  <input name="aiNotes" maxLength={300} className="mt-1 block w-full rounded-lg border border-slate-200 p-2 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 focus-visible:outline-none" />
                </label>
              </div>
            </details>
            <button type="button" className="btn-secondary" disabled={pending || generate.isPending}
              onClick={event => { if (event.currentTarget.form) generate.mutate(event.currentTarget.form) }}>
              {generate.isPending ? 'Đang tạo mô tả…' : 'AI tạo mô tả món'}
            </button>
            {generate.isError && <p role="alert" className="text-sm text-amber-800">{generate.error.message}</p>}
          </div>
          <ItemImagePicker
            imageUrl={image.imageUrl}
            error={image.error}
            pending={pending}
            onSelect={(file) => void image.selectFile(file)}
            onRemove={image.removeImage}
          />
        </fieldset>
        {!item && (
          <p className="rounded-xl bg-amber-50 p-3 text-sm leading-6 text-amber-800">
            Món mới được tạo ở trạng thái ngừng bán. Cần có giá tiêu chuẩn hợp
            lệ và công thức đang hiệu lực trước khi mở bán.
          </p>
        )}
        <FormActions
          pending={pending}
          submitDisabled={!categories.data || !!image.error}
          close={onClose}
        />
      </form>
    </Modal>
  )
}
