import { Link } from 'react-router-dom'
import { useOrderTracking } from '../../order-tracking/hooks/useOrderTracking'
import { OrderStatusBadge } from '../../order-tracking/components/OrderStatusBadge'
import { orderTrackingError } from '../../order-tracking/api/orderTrackingApi'

export function TableOrderUpdates({ onClose }: { onClose: () => void }) {
  const { orders, query } = useOrderTracking(true)

  return (
    <div className="p-6">
      {query.isPending && (
        <p role="status" className="text-sm text-muted">
          Đang tải đơn tại bàn…
        </p>
      )}
      {query.isError && (
        <div role="alert" className="text-sm">
          <p>{orderTrackingError(query.error)}</p>
          <button
            className="btn-secondary mt-3"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            Tải lại
          </button>
        </div>
      )}
      {orders.length > 0 && (
        <ul className="space-y-3">
          {orders.slice(0, 5).map((order) => (
            <li
              key={order.orderId}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl bg-stone-50 px-3 py-2.5"
            >
              <p className="min-w-0 break-words text-sm font-semibold">
                {order.items.map((item) => item.nameSnapshot).join(', ') || 'Đơn tại bàn'}
              </p>
              <div className="justify-self-end whitespace-nowrap">
                <OrderStatusBadge status={order.status} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {query.isSuccess && !orders.length && (
        <p className="py-6 text-center text-sm text-muted">
          Chưa có đơn gọi món.
        </p>
      )}
      <Link
        to="/orders"
        className="btn-primary mt-5 w-full"
        onClick={onClose}
      >
        Xem tất cả đơn
      </Link>
    </div>
  )
}
