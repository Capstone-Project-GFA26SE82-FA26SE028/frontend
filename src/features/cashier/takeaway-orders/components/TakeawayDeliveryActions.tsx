import { cashShiftError } from '../../shifts/api/cashShiftApi'
import type { useTakeawayOrders } from '../hooks/useTakeawayOrders'
import type { CashierTakeawayOrder } from '../types/types'

export function TakeawayDeliveryActions({
  order,
  listHasError,
  dispatchDelivery,
  cancelDelivery,
}: {
  order: CashierTakeawayOrder
  listHasError: boolean
} & Pick<ReturnType<typeof useTakeawayOrders>, 'dispatchDelivery' | 'cancelDelivery'>) {
  const deliveryStatus = order.delivery?.status ?? 'PendingDispatch'
  const canDispatchDelivery = order.paymentStatus === 'Paid' &&
    !order.cancellationRequested && !!order.version &&
    ['Accepted', 'Cooking', 'ReadyForPickup'].includes(order.status) &&
    (!order.delivery?.externalOrderId || ['CANCELED', 'REJECTED', 'EXPIRED', 'PendingDispatch', 'Failed'].includes(deliveryStatus))
  const canCancelDelivery = !!order.delivery?.externalOrderId &&
    ['ASSIGNING_DRIVER', 'ON_GOING'].includes(deliveryStatus)
  const shareLink = order.delivery?.shareLink && /^https:\/\//i.test(order.delivery.shareLink)
    ? order.delivery.shareLink
    : null
  const deliveryLabels: Record<string, string> = {
    PendingDispatch: 'Chưa gọi tài xế',
    ASSIGNING_DRIVER: 'Đang tìm tài xế',
    ON_GOING: 'Tài xế đang đến quán',
    PICKED_UP: 'Đang giao cho khách',
    COMPLETED: 'Đã giao thành công',
    CANCELED: 'Đã hủy cuốc',
    REJECTED: 'Bị từ chối',
    EXPIRED: 'Hết thời gian tìm xe',
  }

  return (
    <div className="mb-3 space-y-2 rounded-xl border border-slate-200 bg-white p-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-slate-800">Điều phối Lalamove</span>
        <span className="rounded-full bg-sky-50 px-2 py-0.5 font-semibold text-sky-800">
          {deliveryLabels[deliveryStatus] ?? deliveryStatus}
        </span>
      </div>
      {order.delivery?.driverName && (
        <p className="text-slate-700">
          Tài xế: <strong>{order.delivery.driverName}</strong>
          {order.delivery.driverPhone ? ` · ${order.delivery.driverPhone}` : ''}
          {order.delivery.driverPlate ? ` · ${order.delivery.driverPlate}` : ''}
        </p>
      )}
      {order.delivery?.lastError && (
        <p className="text-rose-700">{order.delivery.lastError}</p>
      )}
      {(dispatchDelivery.isError && dispatchDelivery.variables?.orderId === order.orderId) && (
        <p role="alert" className="text-rose-700">{cashShiftError(dispatchDelivery.error)}</p>
      )}
      {(cancelDelivery.isError && cancelDelivery.variables?.orderId === order.orderId) && (
        <p role="alert" className="text-rose-700">{cashShiftError(cancelDelivery.error)}</p>
      )}
      {(canDispatchDelivery || canCancelDelivery || shareLink) && (
        <div className="flex flex-wrap gap-2">
          {canDispatchDelivery && (
            <button
              type="button"
              className="btn-primary flex-1 text-xs"
              disabled={listHasError || dispatchDelivery.isPending}
              onClick={() => dispatchDelivery.mutate(order)}
            >
              {dispatchDelivery.isPending && dispatchDelivery.variables?.orderId === order.orderId
                ? 'Đang gọi tài xế…'
                : 'Gọi tài xế Lalamove'}
            </button>
          )}
          {canCancelDelivery && (
            <button
              type="button"
              className="rounded-lg border border-rose-200 px-2.5 py-1.5 font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
              disabled={listHasError || cancelDelivery.isPending}
              onClick={() => cancelDelivery.mutate(order)}
            >
              {cancelDelivery.isPending && cancelDelivery.variables?.orderId === order.orderId
                ? 'Đang hủy…'
                : 'Hủy cuốc'}
            </button>
          )}
          {shareLink && (
            <a
              href={shareLink}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-emerald-800 hover:bg-emerald-50"
            >
              Theo dõi
            </a>
          )}
        </div>
      )}
    </div>
  )
}
