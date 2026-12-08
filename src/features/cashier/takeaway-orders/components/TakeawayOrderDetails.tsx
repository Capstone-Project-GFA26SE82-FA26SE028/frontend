import { formatCurrency } from '../../../../utils/currency'
import { cashShiftError } from '../../shifts/api/cashShiftApi'
import type { useTakeawayOrders } from '../hooks/useTakeawayOrders'
import type { CashierTakeawayOrder, TakeawayQueueStatus } from '../types/types'
import { TakeawayPickupForm } from './TakeawayPickupForm'
import { TakeawayRefundPanel } from './TakeawayRefundPanel'
import { takeawayRefundAmount } from '../utils/takeawayRefundAmount'
import { RejectTakeawayOrderButton } from './RejectTakeawayOrderButton'
import { printTakeawayOrder } from '../utils/printTakeawayOrder'

export function TakeawayOrderDetails({
  selected,
  restaurantId,
  status,
  listHasError,
  accept,
  collect,
  reject,
  dispatchDelivery,
  cancelDelivery,
}: {
  selected?: CashierTakeawayOrder
  restaurantId: string
  status: TakeawayQueueStatus
  listHasError: boolean
} & Pick<
  ReturnType<typeof useTakeawayOrders>,
  'accept' | 'collect' | 'reject' | 'dispatchDelivery' | 'cancelDelivery'
>) {
  const canAccept = selected?.status === 'PendingConfirmation' &&
    selected.paymentStatus === 'Paid' && !selected.cancellationRequested && !!selected.version
  const canCollect = selected?.status === 'ReadyForPickup' &&
    selected.paymentStatus === 'Paid' && !selected.cancellationRequested && !!selected.version
  const isDelivery = selected?.fulfillmentType === 'Delivery'
  const deliveryStatus = selected?.delivery?.status ?? 'PendingDispatch'
  const canDispatchDelivery = !!selected && isDelivery && selected.paymentStatus === 'Paid' &&
    !selected.cancellationRequested && !!selected.version &&
    ['Accepted', 'Cooking', 'ReadyForPickup'].includes(selected.status) &&
    (!selected.delivery?.externalOrderId || ['CANCELED', 'REJECTED', 'EXPIRED', 'PendingDispatch', 'Failed'].includes(deliveryStatus))
  const canCancelDelivery = !!selected && isDelivery && !!selected.delivery?.externalOrderId &&
    ['ASSIGNING_DRIVER', 'ON_GOING'].includes(deliveryStatus)
  const shareLink = selected?.delivery?.shareLink && /^https:\/\//i.test(selected.delivery.shareLink)
    ? selected.delivery.shareLink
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
    <section aria-label="Chi tiết đơn" className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
      {selected ? (
        <>
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 px-4 py-3.5 sm:px-5">
            <div className="min-w-0 break-words">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-bold text-slate-900">{selected.pickupName || 'Khách đặt online'}</h2>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${isDelivery ? 'bg-sky-50 text-sky-800' : 'bg-stone-100 text-stone-700'}`}>
                  {isDelivery ? 'Giao qua Lalamove' : 'Nhận tại quán'}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600">{selected.orderNumber} · {new Date(selected.createdAt).toLocaleString('vi-VN')}</p>
              {selected.pickupPhone && <p className="mt-1 text-sm text-slate-600">{selected.pickupPhone}</p>}
              {isDelivery && selected.deliveryAddress && (
                <p className="mt-1 text-xs text-slate-700">Địa chỉ: {selected.deliveryAddress}</p>
              )}
              {isDelivery && selected.deliveryNote && (
                <p className="mt-0.5 text-xs text-slate-500">Ghi chú giao: {selected.deliveryNote}</p>
              )}
            </div>
            {selected.paymentStatus === 'Paid' && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">Đã thanh toán</span>
                <button
                  type="button"
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50"
                  onClick={() => void printTakeawayOrder(selected).catch(() => toast.error('Không thể mở bản in.'))}
                >
                  In phiếu đơn
                </button>
              </div>
            )}
          </div>
          <div className="flex justify-between gap-3 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-600 sm:px-5">
            <span>Món đã đặt</span>
            {status !== 'Refunds' && <span>Thành tiền</span>}
          </div>
          <ul className="divide-y divide-slate-100 px-4 sm:px-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain">
            {selected.items.map((item) => (
              <li key={item.orderItemId} className="flex justify-between gap-3 py-3 text-sm">
                <div className="min-w-0 break-words">
                  <p className="font-medium">{item.quantity} × {item.nameSnapshot}</p>
                  {item.options.map((option) => (
                    <p key={option.optionId} className="text-xs text-slate-500">{option.quantity} × {option.name}</p>
                  ))}
                  {item.note && <p className="text-xs text-slate-500">{item.note}</p>}
                </div>
                {status !== 'Refunds' && <span className="shrink-0 font-medium tabular-nums">{formatCurrency(item.lineTotal)}</span>}
              </li>
            ))}
          </ul>
          <div className={`mt-auto shrink-0 border-t border-slate-100 bg-slate-50/70 px-4 py-3.5 sm:px-5 ${status === 'Refunds' ? 'lg:max-h-[65%] lg:overflow-y-auto' : ''}`}>
            {status !== 'Refunds' && isDelivery && (
              <div className="mb-2 flex items-center justify-between gap-3 text-xs text-slate-600">
                <span>Phí giao hàng Lalamove</span>
                <span className="font-medium tabular-nums">{formatCurrency(selected.deliveryFee ?? selected.delivery?.feeAmount ?? 0)}</span>
              </div>
            )}
            <div className="mb-3 flex items-center justify-between gap-3 text-sm font-semibold">
              <span>{status === 'Refunds' ? 'Số tiền hoàn' : 'Tổng tiền'}</span>
              <span className="text-xl font-bold tabular-nums text-emerald-800">{formatCurrency(status === 'Refunds' ? takeawayRefundAmount(selected) : selected.totalAmount)}</span>
            </div>
            {status !== 'Refunds' && isDelivery && ['Accepted', 'Cooking', 'ReadyForPickup'].includes(selected.status) && (
              <div className="mb-3 space-y-2 rounded-xl border border-slate-200 bg-white p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800">Điều phối Lalamove</span>
                  <span className="rounded-full bg-sky-50 px-2 py-0.5 font-semibold text-sky-800">
                    {deliveryLabels[deliveryStatus] ?? deliveryStatus}
                  </span>
                </div>
                {selected.delivery?.driverName && (
                  <p className="text-slate-700">
                    Tài xế: <strong>{selected.delivery.driverName}</strong>
                    {selected.delivery.driverPhone ? ` · ${selected.delivery.driverPhone}` : ''}
                    {selected.delivery.driverPlate ? ` · ${selected.delivery.driverPlate}` : ''}
                  </p>
                )}
                {selected.delivery?.lastError && (
                  <p className="text-rose-700">{selected.delivery.lastError}</p>
                )}
                {(dispatchDelivery.isError && dispatchDelivery.variables?.orderId === selected.orderId) && (
                  <p role="alert" className="text-rose-700">{cashShiftError(dispatchDelivery.error)}</p>
                )}
                {(cancelDelivery.isError && cancelDelivery.variables?.orderId === selected.orderId) && (
                  <p role="alert" className="text-rose-700">{cashShiftError(cancelDelivery.error)}</p>
                )}
                {(canDispatchDelivery || canCancelDelivery || shareLink) && (
                  <div className="flex flex-wrap gap-2">
                    {canDispatchDelivery && (
                      <button
                        type="button"
                        className="btn-primary flex-1 text-xs"
                        disabled={listHasError || dispatchDelivery.isPending}
                        onClick={() => dispatchDelivery.mutate(selected)}
                      >
                        {dispatchDelivery.isPending && dispatchDelivery.variables?.orderId === selected.orderId
                          ? 'Đang gọi tài xế…'
                          : 'Gọi tài xế Lalamove'}
                      </button>
                    )}
                    {canCancelDelivery && (
                      <button
                        type="button"
                        className="rounded-lg border border-rose-200 px-2.5 py-1.5 font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                        disabled={listHasError || cancelDelivery.isPending}
                        onClick={() => cancelDelivery.mutate(selected)}
                      >
                        {cancelDelivery.isPending && cancelDelivery.variables?.orderId === selected.orderId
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
            )}
            {status !== 'Refunds' && selected.cancellationRequested && <p className="mb-3 text-sm text-amber-800">Đơn đang có yêu cầu hủy.</p>}
            {status === 'Refunds' ? (
              <>
                {selected.cancellationReason && <p className="mb-3 text-sm text-slate-600">Lý do: {selected.cancellationReason}</p>}
                <TakeawayRefundPanel key={selected.orderId} restaurantId={restaurantId} order={selected} disabled={listHasError} />
              </>
            ) : status === 'InProgress' ? (
              <p className="text-xs text-slate-600">
                Trạng thái bếp: <strong>{selected.status === 'Cooking' ? 'Đang chế biến' : 'Chờ bếp chế biến'}</strong>.
                {isDelivery ? ' Có thể gọi tài xế Lalamove ngay hoặc đợi món sẵn sàng.' : ''}
              </p>
            ) : status === 'ReadyForPickup' ? (
              <TakeawayPickupForm
                key={selected.orderId}
                disabled={!canCollect || listHasError || collect.isPending}
                pending={collect.isPending && collect.variables?.order.orderId === selected.orderId}
                error={collect.isError && collect.variables?.order.orderId === selected.orderId
                  ? cashShiftError(collect.error) : undefined}
                onCollect={(pickupCode) => collect.mutate({ order: selected, pickupCode })}
              />
            ) : (
              <>
                {accept.isError && accept.variables?.orderId === selected.orderId && (
                  <p role="alert" className="mb-3 text-sm text-rose-700">{cashShiftError(accept.error)}</p>
                )}
                <div className="flex flex-wrap gap-2">
                  <RejectTakeawayOrderButton
                    key={selected.orderId}
                    order={selected}
                    reject={reject}
                    disabled={!canAccept || listHasError || accept.isPending}
                  />
                  <button type="button" className="btn-primary flex-1" disabled={!canAccept || listHasError || accept.isPending || reject.isPending} onClick={() => accept.mutate(selected)}>
                    {accept.isPending && accept.variables?.orderId === selected.orderId ? 'Đang xác nhận…' : 'Xác nhận và chuyển bếp'}
                  </button>
                </div>
              </>
            )}
          </div>
        </>
      ) : (
        <div className="p-4 sm:p-5">
          <h2 className="font-semibold">Chi tiết đơn</h2>
          <p className="mt-1 text-sm text-slate-600">Chọn một đơn để xem chi tiết.</p>
        </div>
      )}
    </section>
  )
}
import { toast } from 'react-toastify'
