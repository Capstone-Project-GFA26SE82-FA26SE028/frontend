import { Icon } from '../../../../components/Icon/Icon'
import { notificationRoles as roles } from '../constants'
import type { Announcement } from '../types/types'

const date = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Asia/Ho_Chi_Minh',
})

export function AnnouncementList({
  items,
  onEdit,
  onConfirm,
  onViewRecipients,
}: {
  items: Announcement[]
  onEdit: (item: Announcement) => void
  onConfirm: (kind: 'send' | 'remove', item: Announcement) => void
  onViewRecipients: (id: string) => void
}) {
  return (
    <>
      {items.length === 0 && (
        <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
          Chưa có thông báo nội bộ.
        </p>
      )}
      {items.map((item) => {
        const { notificationId } = item
        return (
          <article
            key={item.id}
            className="grid gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
          >
            <div className="min-w-0 space-y-1">
              <h2 className="min-w-0 break-words font-semibold text-slate-900">
                {item.title}
              </h2>
              <p className="whitespace-pre-wrap wrap-anywhere text-sm text-slate-700">
                {item.message}
              </p>
              <p className="text-xs text-slate-500">
                {item.allStaff
                  ? 'Toàn bộ nhân viên'
                  : item.recipientRoleIds
                      .map((role) => roles[role] ?? role)
                      .join(', ')}
                {item.sentAt && ' · ' + date.format(new Date(item.sentAt))}
              </p>
            </div>
            <div
              className={
                item.status === 'Draft'
                  ? 'flex flex-wrap items-center gap-2 sm:justify-end'
                  : 'flex flex-wrap items-center gap-2 sm:grid sm:grid-cols-[5rem_9rem]'
              }
            >
              <span
                className={`w-fit rounded-full px-2.5 py-1 text-xs font-semibold ${item.sentAt ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}`}
              >
                {item.sentAt
                  ? 'Đã gửi'
                  : item.status === 'Draft'
                    ? 'Bản nháp'
                    : item.status}
              </span>
              {item.status === 'Draft' ? (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => onEdit(item)}
                  >
                    Sửa
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => onConfirm('send', item)}
                  >
                    Gửi
                  </button>
                  <button
                    type="button"
                    className="btn-secondary text-rose-700"
                    onClick={() => onConfirm('remove', item)}
                  >
                    Xóa nháp
                  </button>
                </div>
              ) : (
                notificationId && (
                  <button
                    type="button"
                    className="inline-flex min-h-9 items-center gap-1 whitespace-nowrap rounded-lg px-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 focus-visible:outline-2"
                    onClick={() => onViewRecipients(notificationId)}
                  >
                    Xem người nhận <Icon name="chevron" size={14} />
                  </button>
                )
              )}
            </div>
          </article>
        )
      })}
    </>
  )
}
