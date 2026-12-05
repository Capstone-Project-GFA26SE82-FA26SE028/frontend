import type { RestaurantOpeningHour } from '../../restaurants/types/types'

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

function parseMinutes(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)/.exec(value.trim())
  if (!match) return null
  return Number(match[1]) * 60 + Number(match[2])
}

function formatMinutes(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

export type TodayOpeningWindow = {
  openLabel: string
  closeLabel: string
  latestStartLabel: string
  openMinutes: number
  closeMinutes: number
  latestStartMinutes: number
  isBookable: boolean
}

export function getTodayOpeningWindow(
  openingHours?: RestaurantOpeningHour[],
  nowMs = Date.now(),
  durationMinutes = 120,
): TodayOpeningWindow | null {
  if (!openingHours) return null
  const vnNow = new Date(nowMs + 7 * 60 * 60 * 1000)
  const today = vnNow.getUTCDay()
  const entry = openingHours.find((hour) => hour.dayOfWeek === today)
  if (!entry) return null
  const openMinutes = parseMinutes(entry.openAt)
  const closeMinutes = parseMinutes(entry.closeAt)
  if (openMinutes === null || closeMinutes === null || openMinutes >= closeMinutes) {
    return null
  }
  const latestStartMinutes = closeMinutes - durationMinutes
  return {
    openLabel: formatMinutes(openMinutes),
    closeLabel: formatMinutes(closeMinutes),
    latestStartLabel:
      latestStartMinutes >= openMinutes
        ? formatMinutes(latestStartMinutes)
        : formatMinutes(openMinutes),
    openMinutes,
    closeMinutes,
    latestStartMinutes,
    isBookable: latestStartMinutes >= openMinutes,
  }
}

export function isTimeWithinOpeningWindow(
  time: string,
  window: TodayOpeningWindow,
): boolean {
  const minutes = parseMinutes(time)
  if (minutes === null) return false
  return (
    window.isBookable &&
    minutes >= window.openMinutes &&
    minutes <= window.latestStartMinutes
  )
}

export function canCustomerCancelReservation(
  item: { status: string; startAt: string },
  nowMs = Date.now(),
): boolean {
  if (item.status !== 'Pending' && item.status !== 'Confirmed') return false
  const startMs = Date.parse(item.startAt)
  return Number.isFinite(startMs) && startMs - 30 * 60 * 1000 > nowMs
}
