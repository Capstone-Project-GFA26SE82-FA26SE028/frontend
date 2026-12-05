import { useAppSelector } from '../../../../app/hooks'
import { usePayOsConfiguration } from '../../payment-methods/hooks/usePayOsConfiguration'
import { useTaxFees } from '../../tax-fees/hooks/useTaxFees'
import { useUserCounts } from '../../users/hooks/useUsers'
export function useDashboard() {
  const userCounts = useUserCounts()
  const user = useAppSelector((s) => s.auth.session?.user)
  const restaurantId = user?.restaurantId || ''
  const { configuration: payOs } = usePayOsConfiguration(restaurantId, user?.userId ?? '')
  const { current: currentFees } = useTaxFees()
  return {
    userCounts,
    restaurantId,
    currentFees,
    payOs: payOs.data,
    userStatus: [
      {
        name: 'Hoạt động',
        value: userCounts.data?.active ?? 0,
        color: '#16805d',
      },
      {
        name: 'Bị khóa',
        value: userCounts.data?.locked ?? 0,
        color: '#d58a94',
      },
    ],
  }
}
