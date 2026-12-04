export const reservationStatuses: Record<
  string,
  { label: string; tone: 'amber' | 'blue' | 'green' | 'slate' | 'red' }
> = {
  Pending: { label: 'Chờ xác nhận', tone: 'amber' },
  Confirmed: { label: 'Đã xác nhận', tone: 'blue' },
  CheckedIn: { label: 'Đã nhận bàn', tone: 'green' },
  Cancelled: { label: 'Đã hủy', tone: 'slate' },
  Rejected: { label: 'Đã từ chối', tone: 'red' },
  Expired: { label: 'Hết hạn duyệt', tone: 'slate' },
  NoShow: { label: 'Không đến', tone: 'red' },
}

const vnDateTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

const vnTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

export function formatReservationWindow(startAt: string, endAt?: string) {
  const start = new Date(startAt)
  if (Number.isNaN(start.getTime())) return startAt
  const startLabel = vnDateTime.format(start)
  if (!endAt) return startLabel
  const end = new Date(endAt)
  if (Number.isNaN(end.getTime())) return startLabel
  return `${startLabel} – ${vnTime.format(end)}`
}

export function formatVietnamTime(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return vnTime.format(date)
}
