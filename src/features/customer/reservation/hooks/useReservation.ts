import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAppSelector } from '../../../../app/hooks'
import { getProfile } from '../../../profile/api/profileApi'
import { getAllOnlineRestaurants } from '../../restaurants/api/restaurantApi'
import { createReservation } from '../api/reservationApi'

export function useReservation() {
  const userId = useAppSelector((state) => state.auth.session?.user.userId)
  const queryClient = useQueryClient()
  const restaurants = useQuery({
    queryKey: ['public-reservation-restaurants'],
    queryFn: ({ signal }) => getAllOnlineRestaurants(signal),
    retry: 1,
  })
  const profile = useQuery({
    queryKey: ['customer-reservation-profile', userId],
    queryFn: ({ signal }) => getProfile(signal),
    enabled: !!userId,
    retry: false,
  })
  const create = useMutation({
    mutationFn: createReservation,
    retry: false,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['my-reservations', userId] })
    },
  })
  return { restaurants, profile, create }
}
