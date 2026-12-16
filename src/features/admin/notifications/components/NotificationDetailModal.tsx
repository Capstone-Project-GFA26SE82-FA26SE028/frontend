import { Modal } from '../../../../components/Modal/Modal'
import type { HistoryDetail } from '../types/types'

const date = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Asia/Ho_Chi_Minh',
})

export function NotificationDetailModal({
  detail,
  pending,
  error,
  onClose,
}: {
  detail?: HistoryDetail
  pending: boolean
  error?: string
  onClose: () => void
}) {
  return (
    <Modal title="Chi tiết thông báo" onClose={onClose}>
      <div className="space-y-3 p-5">
        {pending && <p role="status">Đang tải…</p>}
        {error && (
          <p role="alert" className="text-rose-700">
            {error}
          </p>
        )}
        {detail && (
          <>
            <h2 className="font-semibold">{detail.notification.title}</h2>
            <p className="whitespace-pre-wrap break-words">
              {detail.notification.message}
            </p>
            <h3 className="font-semibold">Người nhận</h3>
            {detail.recipients.length === 0 && <p>Chưa có người nhận.</p>}
            <ul className="divide-y divide-slate-100">
              {detail.recipients.map((recipient) => (
                <li
                  key={recipient.userId}
                  className="flex flex-wrap justify-between gap-2 py-2 text-sm"
                >
                  <span>{recipient.fullName}</span>
                  <span>
                    {recipient.readAt
                      ? 'Đã đọc · ' + date.format(new Date(recipient.readAt))
                      : 'Chưa đọc'}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Modal>
  )
}
