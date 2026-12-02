import type { useNotifications } from '../hooks/useNotifications'
import { notificationError, notificationTime } from '../utils/notification'

export function NotificationDetail({ model, actionClass }: {
  model: ReturnType<typeof useNotifications>
  actionClass: string
}) {
  const { detail, markRead } = model
  const item = detail.data?.notification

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
          {item.readAt ? (
            <p className="text-sm text-slate-500">Đã đọc</p>
          ) : (
            <button type="button" className="btn-secondary" disabled={markRead.isPending} onClick={() => markRead.mutate(item.id)}>
              {markRead.isPending ? 'Đang cập nhật…' : 'Đánh dấu đã đọc'}
            </button>
          )}
        </article>
      )}
    </div>
  )
}
