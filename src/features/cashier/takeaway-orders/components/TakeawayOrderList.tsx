import { Icon } from '../../../../components/Icon/Icon'
import { formatCurrency } from '../../../../utils/currency'
import { cashShiftError } from '../../shifts/api/cashShiftApi'
import type { useTakeawayOrders } from '../hooks/useTakeawayOrders'
import type { TakeawayQueueStatus } from '../types/types'
import { takeawayRefundAmount } from '../utils/takeawayRefundAmount'

const queues = [
  { status: 'PendingConfirmation', label: 'Chờ xác nhận' },
  { status: 'InProgress', label: 'Đang xử lý' },
  { status: 'ReadyForPickup', label: 'Sẵn sàng nhận món' },
  { status: 'Refunds', label: 'Hoàn tiền' },
] as const

export function TakeawayOrderList({
  status,
  orders,
  selectedId,
  onStatusChange,
  onSelect,
}: {
  status: TakeawayQueueStatus
  orders: ReturnType<typeof useTakeawayOrders>['orders']
  selectedId?: string
  onStatusChange: (status: TakeawayQueueStatus) => void
  onSelect: (orderId: string) => void
}) {
  return (
    <section aria-label="Danh sách đơn online" className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Trạng thái đơn online">
          {queues.map((queue) => (
            <button
              key={queue.status}
              type="button"
              aria-pressed={status === queue.status}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 aria-pressed:bg-emerald-50 aria-pressed:text-emerald-800"
              onClick={() => onStatusChange(queue.status)}
            >
              {queue.label}
              {status === queue.status && orders.data && (
                <span className="ml-2 text-xs tabular-nums">{orders.data.length}</span>
              )}
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-label="Làm mới danh sách đơn online"
          title="Làm mới"
          className="grid size-9 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-50"
          disabled={orders.isFetching}
          onClick={() => void orders.refetch()}
        >
          <Icon name="refresh" size={16} />
        </button>
      </div>
      {orders.isPending && <p role="status" className="p-5 text-sm text-slate-600">Đang tải đơn online…</p>}
      {orders.isError && <p role="alert" className="p-5 text-sm text-rose-700">{cashShiftError(orders.error)}</p>}
      {orders.isSuccess && !orders.data.length && (
        <p className="flex-1 bg-slate-50/70 px-4 py-12 text-center text-sm text-slate-600">
          {status === 'Refunds'
            ? 'Chưa có đơn hoàn tiền.'
            : status === 'InProgress'
              ? 'Chưa có đơn đang chuẩn bị.'
              : status === 'ReadyForPickup'
                ? 'Chưa có đơn sẵn sàng nhận món.'
                : 'Chưa có đơn online chờ xác nhận.'}
        </p>
      )}
      <ul className="min-h-0 max-h-[50dvh] flex-1 space-y-1 overflow-y-auto overscroll-contain bg-slate-50/70 p-2 empty:hidden lg:max-h-none">
        {orders.data?.map((order) => (
          <li key={order.orderId}>
            <button
              type="button"
              aria-pressed={order.orderId === selectedId}
              className="flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-left hover:bg-slate-50 aria-pressed:border-emerald-200 aria-pressed:bg-emerald-50"
              onClick={() => onSelect(order.orderId)}
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white text-emerald-800 ring-1 ring-slate-200">
                <Icon name="receipt" size={16} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-semibold">{order.pickupName || 'Khách đặt online'}</span>
                  {order.fulfillmentType === 'Delivery' && (
                    <span className="shrink-0 rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-800">Lalamove</span>
                  )}
                </span>
                <span className="block truncate text-xs text-slate-500">{order.orderNumber}</span>
              </span>
                <span className="shrink-0 text-right text-sm font-semibold tabular-nums text-emerald-800">
                  {formatCurrency(status === 'Refunds' ? takeawayRefundAmount(order) : order.totalAmount)}
                  {status === 'Refunds' && (
                    <span className="block text-xs font-normal text-slate-600">
                      {order.paymentStatus === 'Refunded' ? 'Đã hoàn tiền' : 'Chờ hoàn tiền'}
                    </span>
                  )}
                </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
