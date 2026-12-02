import type { NotificationItem } from '../types/notification'
import { notificationTime } from '../utils/notification'

export function NotificationCard({
  item,
  onSelect,
}: {
  item: NotificationItem
  onSelect: () => void
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors hover:border-emerald-400 border-slate-200 ${item.readAt ? 'bg-white' : 'bg-emerald-50'}`}
      >
        <span className="flex items-start justify-between gap-3">
          <strong className="break-words text-sm">{item.title}</strong>
          {!item.readAt && (
            <span className="shrink-0 text-xs font-semibold text-emerald-700">
              Chưa đọc
            </span>
          )}
        </span>
        <span className="mt-1 line-clamp-2 whitespace-pre-wrap break-words text-sm text-slate-600">
          {item.message}
        </span>
        <span className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
          <time dateTime={item.createdAt || undefined} className="text-slate-500">
            {notificationTime(item.createdAt)}
          </time>
          <span className="ml-auto font-semibold text-emerald-800">
            Xem chi tiết <span aria-hidden="true">›</span>
          </span>
        </span>
      </button>
    </li>
  )
}
