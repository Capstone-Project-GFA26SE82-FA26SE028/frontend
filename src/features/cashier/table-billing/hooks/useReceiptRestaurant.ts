import { useQuery } from '@tanstack/react-query'
import { getOnlineRestaurants } from '../../../customer/restaurants/api/restaurantApi'

export function useReceiptRestaurant(restaurantId: string, enabled = true) {
  return useQuery({
    queryKey: ['cashier', 'receipt-restaurant', restaurantId],
    enabled,
    staleTime: 60_000,
    retry: false,
    queryFn: async ({ signal }) => {
      for (let page = 1; ; page++) {
        const result = await getOnlineRestaurants(page, 100, signal)
        const match = result.items.find((entry) => entry.restaurantId === restaurantId)
        if (match) return match.restaurantName
        if (!result.items.length || page * result.pageSize >= result.totalCount) return null
      }
    },
  })
}
