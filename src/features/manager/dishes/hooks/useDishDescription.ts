import { useMutation } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { axiosClient } from '../../../../api/axiosClient'

export function useDishDescription(onDescription: (description: string) => void) {
  return useMutation({
    mutationFn: async (form: HTMLFormElement) => {
      const fields = new FormData(form)
      const itemName = String(fields.get('name') ?? '').trim()
      const category = form.elements.namedItem('category')
      if (itemName.length < 2 || itemName.length > 150) {
        throw new Error('Nhập tên món từ 2 đến 150 ký tự.')
      }
      if (!(category instanceof HTMLSelectElement) || !category.value) {
        throw new Error('Chọn danh mục trước khi tạo mô tả.')
      }

      try {
        const { data } = await axiosClient.post<{
          isSuccess: boolean
          result?: { description: string }
        }>('/ai/dishes/generate-description', {
          itemName,
          categoryName: category.selectedOptions[0]?.label.slice(0, 100) ?? '',
          ingredients: fields.getAll('aiIngredients').map(String).slice(0, 20),
          notes: String(fields.get('aiNotes') ?? '').trim() || undefined,
        }, { timeout: 100_000 })
        if (!data.isSuccess || !data.result?.description) throw new Error('Chưa thể tạo mô tả món.')
        return data.result.description.slice(0, 2000)
      } catch (error) {
        if (isAxiosError(error)) {
          if ([401, 403].includes(error.response?.status ?? 0)) {
            throw new Error('Vui lòng đăng nhập lại để dùng AI.', { cause: error })
          }
          throw new Error('AI chưa thể tạo mô tả. Bạn vẫn có thể nhập mô tả thủ công.', { cause: error })
        }
        throw error
      }
    },
    onSuccess: onDescription,
  })
}
