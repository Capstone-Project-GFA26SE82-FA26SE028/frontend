import { useState } from 'react'
import { useAppSelector } from '../../../../app/hooks'
import { Icon } from '../../../../components/Icon/Icon'
import { formatCurrency } from '../../../../utils/currency'
import { cashShiftError } from '../../shifts/api/cashShiftApi'
import { useTakeawayOrders } from '../hooks/useTakeawayOrders'

export function TakeawayOrdersPage() {
  const user = useAppSelector((state) => state.auth.session?.user)
  const restaurantId = user?.restaurantId ?? ''
  const { orders, accept } = useTakeawayOrders(restaurantId, user?.userId ?? '')
  const [selectedId, setSelectedId] = useState<string>()
  const selected = orders.data?.find((order) => order.orderId === selectedId) ?? orders.data?.[0]
  const canAccept = selected?.status === 'PendingConfirmation' &&
    selected.paymentStatus === 'Paid' && !selected.cancellationRequested && !!selected.version

  return (
    <div className="flex w-full min-h-0 min-w-0 flex-col self-stretch py-2">
      <h1 className="mb-4 shrink-0 text-xl font-bold tracking-tight text-slate-900">Đơn online</h1>
      {!restaurantId ? (
        <p>Chưa tìm thấy nhà hàng được phân công.</p>
      ) : (
        <div className="grid min-h-0 flex-1 content-start gap-3 lg:grid-rows-[minmax(0,1fr)] lg:content-stretch lg:grid-cols-[minmax(0,1fr)_420px] 2xl:grid-cols-[minmax(0,1fr)_480px]">
          <section aria-label="Danh sách đơn online" className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                Chờ xác nhận
                {orders.data && <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs text-emerald-800">{orders.data.length}</span>}
              </h2>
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
                Chưa có đơn online chờ xác nhận.
              </p>
            )}
            <ul className="min-h-0 max-h-[50dvh] flex-1 space-y-1 overflow-y-auto overscroll-contain bg-slate-50/70 p-2 empty:hidden lg:max-h-none">
              {orders.data?.map((order) => (
                <li key={order.orderId}>
                  <button
                    type="button"
                    aria-pressed={order.orderId === selected?.orderId}
                    className="flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-left hover:bg-slate-50 aria-pressed:border-emerald-200 aria-pressed:bg-emerald-50"
                    onClick={() => setSelectedId(order.orderId)}
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white text-emerald-800 ring-1 ring-slate-200">
                      <Icon name="receipt" size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{order.pickupName || 'Khách đặt online'}</span>
                      <span className="block truncate text-xs text-slate-500">{order.orderNumber}</span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold tabular-nums text-emerald-800">{formatCurrency(order.totalAmount)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <section aria-label="Chi tiết đơn" className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {selected ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 px-4 py-3.5 sm:px-5">
                  <div className="min-w-0 break-words">
                    <h2 className="font-bold text-slate-900">{selected.pickupName || 'Khách đặt online'}</h2>
                    <p className="mt-1 text-xs text-slate-600">{selected.orderNumber} · {new Date(selected.createdAt).toLocaleString('vi-VN')}</p>
                    {selected.pickupPhone && <p className="mt-1 text-sm text-slate-600">{selected.pickupPhone}</p>}
                  </div>
                  {selected.paymentStatus === 'Paid' && (
                    <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">Đã thanh toán</span>
                  )}
                </div>
                <div className="flex justify-between gap-3 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-600 sm:px-5">
                  <span>Món đã đặt</span>
                  <span>Thành tiền</span>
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
                      <span className="shrink-0 font-medium tabular-nums">{formatCurrency(item.lineTotal)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-auto shrink-0 border-t border-slate-100 bg-slate-50/70 px-4 py-3.5 sm:px-5">
                  <div className="mb-3 flex items-center justify-between gap-3 text-sm font-semibold">
                    <span>Tổng tiền</span>
                    <span className="text-xl font-bold tabular-nums text-emerald-800">{formatCurrency(selected.totalAmount)}</span>
                  </div>
                  {selected.cancellationRequested && <p className="mb-3 text-sm text-amber-800">Đơn đang có yêu cầu hủy.</p>}
                  {accept.isError && accept.variables?.orderId === selected.orderId && (
                    <p role="alert" className="mb-3 text-sm text-rose-700">{cashShiftError(accept.error)}</p>
                  )}
                  <button type="button" className="btn-primary w-full" disabled={!canAccept || orders.isError || accept.isPending} onClick={() => accept.mutate(selected)}>
                    {accept.isPending && accept.variables?.orderId === selected.orderId ? 'Đang xác nhận…' : 'Xác nhận và chuyển bếp'}
                  </button>
                </div>
              </>
            ) : (
              <div className="p-4 sm:p-5">
                <h2 className="font-semibold">Chi tiết đơn</h2>
                <p className="mt-1 text-sm text-slate-600">Chọn một đơn để xem chi tiết.</p>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
