import type { HistoryItem } from '../types/types'

const date = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Asia/Ho_Chi_Minh',
})

export function NotificationHistoryList({
  items,
  onViewRecipients,
}: {
  items: HistoryItem[]
  onViewRecipients: (id: string) => void
}) {
  return (
    <>
      {items.length === 0 && <p>Chưa có thông báo đã gửi.</p>}
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onViewRecipients(item.id)}
          className="flex w-full flex-wrap justify-between gap-2 rounded-xl border border-slate-200 p-4 text-left hover:bg-slate-50"
        >
          <span className="font-semibold">{item.title}</span>
          <span className="text-sm text-slate-600">
            {date.format(new Date(item.createdAt))}
          </span>
        </button>
      ))}
    </>
  )
}
