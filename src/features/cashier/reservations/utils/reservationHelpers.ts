const vnDateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const vnTimeInputFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

export function getVietnamDateKey(date = new Date()): string {
  return vnDateFormat.format(date)
}

export function getReservationDateAndTime(iso: string): {
  date: string
  time: string
} {
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) {
    return { date: getVietnamDateKey(), time: '18:00' }
  }
  return {
    date: vnDateFormat.format(parsed),
    time: vnTimeInputFormat.format(parsed),
  }
}

export function buildVietnamIsoTimestamp(date: string, time: string): string {
  return `${date}T${time}:00+07:00`
}

export function buildDateFilterRange(date: string): {
  from?: string
  to?: string
} {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return {}
  const from = new Date(`${date}T00:00:00+07:00`)
  if (Number.isNaN(from.getTime())) return {}
  const to = new Date(from.getTime() + 24 * 60 * 60 * 1000)
  return {
    from: from.toISOString(),
    to: to.toISOString(),
  }
}

export function canStaffConfirmOrReject(
  reservation: { status: string; startAt: string },
  nowMs = Date.now(),
): boolean {
  if (reservation.status !== 'Pending') return false
  const startMs = Date.parse(reservation.startAt)
  return Number.isFinite(startMs) && startMs - 30 * 60 * 1000 >= nowMs
}

export function canStaffModifyConfirmed(
  reservation: { status: string; startAt: string },
  nowMs = Date.now(),
): boolean {
  if (reservation.status !== 'Confirmed') return false
  const startMs = Date.parse(reservation.startAt)
  return Number.isFinite(startMs) && startMs - 30 * 60 * 1000 >= nowMs
}

export function canStaffCheckIn(
  reservation: { status: string; startAt: string; holdUntil?: string | null },
  nowMs = Date.now(),
): boolean {
  if (reservation.status !== 'Confirmed') return false
  const startMs = Date.parse(reservation.startAt)
  const holdUntilMs = reservation.holdUntil
    ? Date.parse(reservation.holdUntil)
    : startMs + 30 * 60 * 1000
  if (!Number.isFinite(startMs) || !Number.isFinite(holdUntilMs)) return false
  const holdStartsMs = startMs - 30 * 60 * 1000
  return nowMs >= holdStartsMs && nowMs < holdUntilMs
}
