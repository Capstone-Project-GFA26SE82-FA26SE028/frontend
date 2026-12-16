import { Icon } from '../../../components/Icon/Icon'
import { notificationTypes, NOTIFICATION_PAGE_SIZE } from '../constants/notification'
import type { useNotifications } from '../hooks/useNotifications'
import { notificationError } from '../utils/notification'
import { NotificationDetail } from '../components/NotificationDetail'
import { NotificationCard } from '../components/NotificationCard'

const actionClass = 'min-h-10 rounded-xl px-3 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-40'

export function NotificationsPanel({
  model,
  role,
  onClose,
}: {
  role?: string
  onClose: () => void
  model: ReturnType<typeof useNotifications>
}) {
  const { unread, list, markRead, selectedId } = model
  const count = unread.data?.count ?? 0
  const pages = Math.max(1, Math.ceil((list.data?.totalCount ?? 0) / NOTIFICATION_PAGE_SIZE))

  return (
    <div className={selectedId ? "space-y-3 p-4 pt-2 sm:p-5 sm:pt-3" : "space-y-4 p-4 sm:p-5"}>
      {markRead.isError && (
        <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">
          {notificationError(markRead.error)}
        </p>
      )}
      {selectedId ? (
        <NotificationDetail model={model} actionClass={actionClass} onOpenOrder={role === 'customer' ? onClose : undefined} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <div aria-label="Lọc theo trạng thái đọc" role="group" className="flex rounded-xl bg-slate-100 p-1">
              {[false, true].map((unreadOnly) => (
                <button
                  key={String(unreadOnly)}
                  type="button"
                  aria-pressed={model.unreadOnly === unreadOnly}
                  className="min-h-9 rounded-lg px-3 text-sm font-medium text-slate-600 aria-pressed:bg-white aria-pressed:text-emerald-800 aria-pressed:shadow-sm"
                  onClick={() => model.filterUnread(unreadOnly)}
                >
                  {unreadOnly ? `Chưa đọc${count ? ` (${count})` : ''}` : 'Tất cả'}
                </button>
              ))}
            </div>
            {count > 0 && (
              <button type="button" className={actionClass} disabled={markRead.isPending} onClick={() => markRead.mutate(undefined)}>
                Đọc tất cả
              </button>
            )}

            {role !== 'customer' && (
              <select
                aria-label="Loại thông báo"
                className="h-9 min-w-0 max-w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500/30"
                value={model.type}
                onChange={(event) => model.filterType(event.target.value)}
              >
                {notificationTypes.filter((type) => role === 'kitchen' || type.value !== 'KitchenOrderAccepted').map((type) => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
            )}
            <button type="button" aria-label="Làm mới thông báo" title="Làm mới" className={actionClass + " ml-auto shrink-0"} disabled={list.isFetching} onClick={model.refresh}>
              <Icon name="refresh" size={17} />
            </button>
          </div>
          {list.isPending && <p role="status" className="py-6 text-center text-sm text-slate-500">Đang tải thông báo…</p>}
          {list.isError && (
            <div role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">
              <p>{notificationError(list.error)}</p>
              <button type="button" className={actionClass} onClick={() => void list.refetch()}>Thử lại</button>
            </div>
          )}
          {list.isSuccess && list.data.items.length === 0 && (
            <div className="rounded-2xl bg-slate-50 px-4 py-8 text-center">
              <span className="mx-auto mb-3 grid size-10 place-items-center rounded-xl bg-white text-slate-500"><Icon name="bell" size={19} /></span>
              <p className="text-sm font-medium text-slate-700">
                {model.type ? 'Không có thông báo phù hợp.' : model.unreadOnly ? 'Bạn đã đọc hết thông báo.' : 'Chưa có thông báo.'}
              </p>
            </div>
          )}
          {!!list.data?.items.length && (
            <ul className="space-y-2">
              {list.data.items.map((notification) => (
                <NotificationCard key={notification.id} item={notification} onSelect={() => model.select(notification.id)} />
              ))}
            </ul>
          )}
          {(pages > 1 || model.page > 1) && (
            <nav aria-label="Phân trang thông báo" className="flex items-center justify-between border-t border-slate-100 pt-2 text-sm">
              <button type="button" className={actionClass} disabled={model.page <= 1 || list.isFetching} onClick={() => model.setPage(model.page - 1)}>Trang trước</button>
              <span>{model.page} / {pages}</span>
              <button type="button" className={actionClass} disabled={!list.data || model.page >= pages || list.isFetching} onClick={() => model.setPage(model.page + 1)}>Trang sau</button>
            </nav>
          )}
        </>
      )}
    </div>
  )
}
