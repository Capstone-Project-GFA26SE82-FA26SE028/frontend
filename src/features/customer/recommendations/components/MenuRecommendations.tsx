import { useQuery } from '@tanstack/react-query'
import { useAppSelector } from '../../../../app/hooks'
import { formatCurrency } from '../../../../utils/currency'
import { DishImage } from '../../menu/components/DishImage'
import { getMenuRecommendations } from '../api/recommendationApi'

type Props = (
  | { sessionId: string; restaurantId?: never }
  | { restaurantId: string; sessionId?: never }
) & { onSelectDish: (id: string) => void }

export function MenuRecommendations({ sessionId, restaurantId, onSelectDish }: Props) {
  const userId = useAppSelector(state => state.auth.session?.user.userId)
  const scope = restaurantId ? 'restaurants' : 'table-sessions'
  const id = restaurantId ?? sessionId ?? ''
  const query = useQuery({
    queryKey: ['menu-recommendations', scope, id, userId],
    queryFn: ({ signal }) => getMenuRecommendations(scope, id, signal),
    retry: false,
    staleTime: 30_000,
  })

  if (query.isPending) return <p className="py-3 text-sm text-muted" role="status">Đang tải gợi ý món…</p>
  if (query.isError || !query.data?.items.length) return null

  return (
    <section className="mt-5 mb-2 rounded-2xl border border-emerald-100 bg-emerald-50/40 p-4">
      <h2 className="mb-3 text-lg font-semibold text-ink">{query.data.headline}</h2>
      <ul className="grid auto-cols-[minmax(10rem,1fr)] grid-flow-col gap-3 overflow-x-auto pb-2 xl:grid-flow-row xl:grid-cols-4 xl:overflow-visible xl:pb-0">
        {query.data.items.map(({ item, badge, reason }) => (
          <li key={item.itemId}>
            <button type="button" disabled={!item.canOrder || item.price === null}
              onClick={() => onSelectDish(item.itemId)}
              className="flex h-full w-full flex-col items-stretch overflow-hidden rounded-xl border border-stone-200 bg-white text-left hover:border-emerald-500 disabled:opacity-60 xl:flex-row xl:items-center xl:gap-3 xl:p-3">
              <DishImage src={item.imageUrl} name={item.itemName} className="h-24 w-full shrink-0 xl:size-16 xl:rounded-lg" />
              <span className="block min-w-0 flex-1 space-y-1.5 p-3 xl:space-y-1 xl:p-0">
                <span className="inline-block rounded-full bg-mint px-2 py-0.5 text-xs text-brand">{badge}</span>
                <span className="block text-sm font-semibold leading-snug">{item.itemName}</span>
                <span className="block line-clamp-2 text-xs text-muted">{reason}</span>
                {item.price !== null && <span className="block text-sm font-semibold text-brand">{formatCurrency(item.price)}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
