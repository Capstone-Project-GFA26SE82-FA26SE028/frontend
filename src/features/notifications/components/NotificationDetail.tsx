import { Icon } from '../../../components/Icon/Icon'
import { Link } from 'react-router-dom'
import type { useNotifications } from '../hooks/useNotifications'
import { notificationError, notificationTime } from '../utils/notification'

export function NotificationDetail({ model, actionClass, onOpenOrder }: {
  model: ReturnType<typeof useNotifications>
  actionClass: string
  onOpenOrder?: () => void
}) {
  const { detail, markRead } = model
  const item = detail.data?.notification

  const orderUrl =
    onOpenOrder &&
    item?.entityType === 'Order' &&
    item.restaurantId &&
    item.entityId &&
    (item.type.startsWith('Takeaway') || item.type.startsWith('Refund'))
      ? `/restaurants/${encodeURIComponent(item.restaurantId)}/checkout?order=${encodeURIComponent(item.entityId)}`
      : null

  return (
    <div className="space-y-2">
      <button type="button" className="inline-flex min-h-9 items-center rounded-lg px-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50" onClick={() => model.select('')}>
        ‹ Về danh sách
      </button>
      {detail.isPending && <p role="status" className="text-sm text-slate-600">Đang tải thông báo…</p>}
      {detail.isError && (
        <div role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">
          <p>{notificationError(detail.error)}</p>
          <button type="button" className={actionClass} onClick={() => void detail.refetch()}>Thử lại</button>
        </div>
      )}
      {item && (
        <article className="space-y-3 rounded-2xl border border-slate-200 p-4">
          <time dateTime={item.createdAt || undefined} className="text-xs text-slate-500">
            {notificationTime(item.createdAt)}
          </time>
          <h3 className="break-words text-lg font-bold">{item.title}</h3>
          <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{item.message}</p>
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-slate-100 pt-2">
            {item.readAt ? (
              <p className="text-sm text-slate-500">Đã đọc</p>
            ) : (
              <button type="button" className="btn-secondary" disabled={markRead.isPending} onClick={() => markRead.mutate(item.id)}>
                {markRead.isPending ? 'Đang cập nhật…' : 'Đánh dấu đã đọc'}
              </button>
            )}
            {orderUrl && (
              <Link
                to={orderUrl}
                onClick={onOpenOrder}
                className="ml-auto inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-emerald-50 px-3 text-sm font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                Xem đơn hàng
                <Icon name="arrow" size={15} />
              </Link>
            )}
          </div>
        </article>
      )}
    </div>
  )
}
