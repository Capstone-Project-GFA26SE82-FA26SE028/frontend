import { PAGE_SIZE } from '../../../../components/Pagination/Pagination'
import { useQuery } from '@tanstack/react-query'
import { getChoices, getPage } from '../api/catalogApi'
import { itemSchema, priceSchema } from '../schemas/catalogSchema'
import type { Price } from '../types/catalog'

export function useItems(
  query: string,
  categoryId: string,
  status: string,
  page: number,
) {
  return useQuery({
    queryKey: ['manager-catalog', 'items', query, categoryId, status, page],
    queryFn: ({ signal }) =>
      getPage(
        '/items',
        itemSchema,
        {
          page,
          pageSize: PAGE_SIZE,
          search: query || undefined,
          categoryId: categoryId || undefined,
          availability: status || undefined,
        },
        signal,
      ),
  })
}

export function useItemPrices() {
  return useQuery({
    queryKey: ['manager-catalog', 'prices', 'choices'],
    queryFn: ({ signal }) => getChoices('/prices', priceSchema, signal),
    staleTime: 30000,
  })
}

export function buildEffectivePriceMap(prices?: Price[]): Record<string, number> {
  if (!prices?.length) return {}
  const now = Date.now()
  const grouped = new Map<string, Price[]>()

  for (const price of prices) {
    const start = new Date(price.effectiveFrom).getTime()
    const end = price.effectiveTo ? new Date(price.effectiveTo).getTime() : null
    if (start > now || (end !== null && end <= now)) continue
    const list = grouped.get(price.itemId) || []
    list.push(price)
    grouped.set(price.itemId, list)
  }

  const result: Record<string, number> = {}
  for (const [itemId, active] of grouped) {
    const chosen =
      active.find((p) => p.channel === 'AllChannels' && !p.dailyStart && !p.dailyEnd) ||
      active.find((p) => p.channel === 'AllChannels') ||
      active.find((p) => !p.dailyStart && !p.dailyEnd) ||
      active[0]
    if (chosen) {
      result[itemId] = chosen.amount
    }
  }
  return result
}
