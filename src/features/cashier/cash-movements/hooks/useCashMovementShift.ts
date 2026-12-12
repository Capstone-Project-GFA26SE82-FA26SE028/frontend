import { useQuery } from '@tanstack/react-query'
import { useAppSelector } from '../../../../app/hooks'
import { getCashMovementShift } from '../api/cashMovementApi'

export function useCashMovementShift() {
  const user = useAppSelector((state) => state.auth.session!.user)
  const restaurantId = user.restaurantId || ''
  const workspace = useQuery({
    queryKey: ['cashier', 'cash-movement-shift', user.userId, restaurantId],
    queryFn: ({ signal }) => getCashMovementShift(restaurantId, signal),
    enabled: !!restaurantId,
    retry: false,
    refetchOnWindowFocus: true,
  })

  return { user, restaurantId, workspace }
}
