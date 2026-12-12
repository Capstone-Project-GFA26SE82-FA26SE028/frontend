import { useState } from 'react'
import { useAppSelector } from '../../../../app/hooks'
import { TakeawayOrderDetails } from '../components/TakeawayOrderDetails'
import { TakeawayOrderList } from '../components/TakeawayOrderList'
import { useTakeawayOrders } from '../hooks/useTakeawayOrders'
import type { TakeawayQueueStatus } from '../types/types'

export function TakeawayOrdersPage() {
  const user = useAppSelector((state) => state.auth.session?.user)
  const restaurantId = user?.restaurantId ?? ''
  const [status, setStatus] = useState<TakeawayQueueStatus>('PendingConfirmation')
  const { orders, accept, collect, reject, dispatchDelivery, cancelDelivery } =
    useTakeawayOrders(restaurantId, user?.userId ?? '', status)
  const [selectedId, setSelectedId] = useState<string>()
  const selected = orders.data?.find((order) => order.orderId === selectedId) ?? orders.data?.[0]

  return (
    <div className="flex w-full min-h-0 min-w-0 flex-col self-stretch py-2">
      {!restaurantId ? (
        <p>Chưa tìm thấy nhà hàng được phân công.</p>
      ) : (
        <div className="grid min-h-0 flex-1 content-start gap-3 lg:grid-rows-[minmax(0,1fr)] lg:content-stretch lg:grid-cols-[minmax(0,1fr)_420px] 2xl:grid-cols-[minmax(0,1fr)_480px]">
          <TakeawayOrderList
            status={status}
            orders={orders}
            selectedId={selected?.orderId}
            onStatusChange={(nextStatus) => {
              if (status === nextStatus) return
              setSelectedId(undefined)
              setStatus(nextStatus)
            }}
            onSelect={setSelectedId}
          />
          <TakeawayOrderDetails
            selected={selected}
            restaurantId={restaurantId}
            status={status}
            listHasError={orders.isError}
            accept={accept}
            collect={collect}
            reject={reject}
            dispatchDelivery={dispatchDelivery}
            cancelDelivery={cancelDelivery}
          />
        </div>
      )}
    </div>
  )
}
