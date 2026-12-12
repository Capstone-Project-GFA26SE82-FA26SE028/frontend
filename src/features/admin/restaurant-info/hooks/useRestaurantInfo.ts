import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { getRestaurant, saveRestaurant, uploadRestaurantLogo } from '../api/restaurantApi'
import type { RestaurantValues } from '../schemas/restaurantSchema'

export function useRestaurantInfo(restaurantId: string) {
  const queryClient = useQueryClient()

  const queryKey = ['restaurant', 'admin-info', restaurantId]
  const detail = useQuery({
    queryKey,
    queryFn: ({ signal }) => getRestaurant(restaurantId, signal),
    enabled: !!restaurantId,
  })

  const save = useMutation({
    mutationFn: async ({ values, logoFile }: { values: RestaurantValues; logoFile?: File }) => {
      const updated = await saveRestaurant(values, restaurantId)
      if (logoFile) {
        const logoUrl = await uploadRestaurantLogo(restaurantId, logoFile)
        return { ...updated, logoUrl }
      }
      return updated
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKey, updated)
      void queryClient.invalidateQueries({ queryKey: ['restaurants'] })
      toast.success('Đã cập nhật thông tin nhà hàng.')
    },
  })

  return { detail, save }
}
