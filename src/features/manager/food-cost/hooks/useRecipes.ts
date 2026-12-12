import { useQuery } from '@tanstack/react-query'
import { appliedPrice } from '../api/catalogApi'
import { getEstimatedItemCost, getRecipes } from '../api/ingredientApi'

export function useRecipes(itemId: string) {
  return useQuery({
    queryKey: ['manager-inventory', 'recipes', itemId],
    queryFn: ({ signal }) => getRecipes(itemId, signal),
    enabled: Boolean(itemId),
  })
}

export function useEstimatedCost(itemId: string, enabled: boolean) {
  return useQuery({
    queryKey: ['manager-inventory', 'estimated-cost', itemId],
    queryFn: ({ signal }) => getEstimatedItemCost(itemId, signal),
    enabled: Boolean(itemId) && enabled,
    retry: false,
  })
}

export function useCurrentItemPrice(itemId: string) {
  return useQuery({
    queryKey: ['manager-inventory', 'current-price', itemId],
    queryFn: () => appliedPrice(itemId, 'DineIn', new Date().toISOString()),
    enabled: Boolean(itemId),
    retry: false,
  })
}
