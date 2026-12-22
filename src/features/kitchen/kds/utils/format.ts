export const clock = (n: number) =>
  new Date(n).toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  })

export function formatOrderCode(
  orderNumber: string,
  tableCode?: string | null,
  channel?: string | null,
) {
  if (tableCode?.trim()) {
    return `Bàn ${tableCode.trim()}`
  }
  const trimmed = orderNumber.trim()
  const short =
    (trimmed.startsWith('ORD-') || trimmed.startsWith('TR-')) &&
    trimmed.length > 12
      ? `#${trimmed.slice(-6).toUpperCase()}`
      : trimmed
  if (channel === 'Takeaway') {
    return `Mang đi · ${short}`
  }
  return short
}
export const dateTime = (n: number) =>
  Number.isFinite(n)
    ? new Date(n).toLocaleString('vi-VN')
    : 'Chưa có hạn sử dụng'
export const elapsed = (start: number, now: number) =>
  `${Math.max(0, Math.floor((now - start) / 60000))} phút`

export function formatMmSs(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const mm = String(minutes).padStart(2, '0')
  const ss = String(seconds).padStart(2, '0')
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`
}
const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim()
export const matches = (value: string, query: string) =>
  normalize(value).includes(normalize(query))

export const LATE_PRIORITY_BOOST = 100

export function isTicketLate(
  t: {
    status: string
    isLate?: boolean
    dueAt?: number
    created: number
    started?: number
    estimatedMinutes?: number | null
  },
  now: number,
) {
  if (t.status === 'Ready' || t.status === 'Served' || t.status === 'Cancelled') {
    return false
  }
  if (t.isLate) {
    return true
  }
  if (t.status === 'Cooking') {
    const started = t.started || t.created
    if (t.dueAt) {
      return now >= t.dueAt
    }
    if (t.estimatedMinutes && t.estimatedMinutes > 0) {
      return now - started >= t.estimatedMinutes * 60000
    }
    return now - started >= 10 * 60000
  }
  if (t.status === 'Pending') {
    return t.dueAt ? now >= t.dueAt : now - t.created >= 10 * 60000
  }
  return false
}

export function getEffectiveTicketPriority(
  ticket: { priority?: number },
  isLate: boolean,
) {
  const base = Math.max(0, ticket.priority ?? 0)
  if (base >= 900) {
    return base
  }
  return base + (isLate ? LATE_PRIORITY_BOOST : 0)
}

export type TicketTimeStatus = 'normal' | 'warning' | 'late'

export function getTicketTimeUrgency(
  ticket: {
    status: string
    created: number
    started?: number
    finished?: number
    dueAt?: number
    isLate?: boolean
    estimatedMinutes?: number | null
  },
  now: number,
  isLateExplicit = false,
): {
  status: TicketTimeStatus
  label: string
  elapsedMinutes: number
  progressPercent?: number
} {
  // Món đã hoàn thành
  if (ticket.status === 'Ready') {
    return {
      status: 'normal',
      label: ticket.finished ? `Xong lúc ${clock(ticket.finished)}` : 'Đã xong',
      elapsedMinutes: ticket.finished
        ? Math.max(0, Math.floor((now - ticket.finished) / 60000))
        : 0,
    }
  }

  // Món đang tạm hoãn (Hold)
  if (ticket.status === 'Hold') {
    return {
      status: 'normal',
      label: 'Đang giữ món',
      elapsedMinutes: Math.max(0, Math.floor((now - ticket.created) / 60000)),
    }
  }

  // Món đang nấu (Cooking)
  if (ticket.status === 'Cooking') {
    const started = ticket.started || ticket.created
    const elapsedMs = Math.max(0, now - started)
    const elapsedMinutes = Math.floor(elapsedMs / 60000)

    if (ticket.estimatedMinutes && ticket.estimatedMinutes > 0) {
      const targetMs = ticket.estimatedMinutes * 60000
      const remainingMs = targetMs - elapsedMs
      const percent = Math.min(100, Math.round((elapsedMs / targetMs) * 100))

      if (remainingMs <= 0 || ticket.isLate || isLateExplicit) {
        const overdueMs = Math.max(0, elapsedMs - targetMs)
        return {
          status: 'late',
          label: overdueMs > 0 ? `Quá giờ +${formatMmSs(overdueMs)}` : 'Quá giờ',
          elapsedMinutes,
          progressPercent: 100,
        }
      }

      // Đổi màu vàng cam khi gần hết thời gian (đã nấu >= 70% hoặc còn <= 2 phút)
      if (percent >= 70 || remainingMs <= 2 * 60000) {
        return {
          status: 'warning',
          label: `Sắp hết · ${formatMmSs(remainingMs)}`,
          elapsedMinutes,
          progressPercent: percent,
        }
      }

      return {
        status: 'normal',
        label: `Còn ${formatMmSs(remainingMs)}`,
        elapsedMinutes,
        progressPercent: percent,
      }
    }

    // Không có định mức phút: >= 10p là trễ, >= 7p là cảnh báo sắp trễ
    if (ticket.isLate || isLateExplicit || elapsedMinutes >= 10) {
      return {
        status: 'late',
        label: `Nấu lâu · ${formatMmSs(elapsedMs)}`,
        elapsedMinutes,
        progressPercent: 100,
      }
    }
    if (elapsedMinutes >= 7) {
      return {
        status: 'warning',
        label: `Sắp quá giờ · ${formatMmSs(elapsedMs)}`,
        elapsedMinutes,
        progressPercent: 80,
      }
    }
    return {
      status: 'normal',
      label: `Đang nấu ${formatMmSs(elapsedMs)}`,
      elapsedMinutes,
      progressPercent: 40,
    }
  }

  // Nếu đã được đánh dấu trễ giờ sẵn (Pending / Hold)
  if (ticket.isLate || isLateExplicit) {
    const elapsedMs = Math.max(0, now - ticket.created)
    return {
      status: 'late',
      label: `Trễ giờ · ${formatMmSs(elapsedMs)}`,
      elapsedMinutes: Math.floor(elapsedMs / 60000),
      progressPercent: 100,
    }
  }

  // Món đang chờ (Pending)
  const waitMs = Math.max(0, now - ticket.created)
  const waitMinutes = Math.floor(waitMs / 60000)
  if (ticket.dueAt) {
    if (now >= ticket.dueAt) {
      return {
        status: 'late',
        label: `Quá giờ +${formatMmSs(now - ticket.dueAt)}`,
        elapsedMinutes: waitMinutes,
        progressPercent: 100,
      }
    }
    if (ticket.dueAt - now <= 3 * 60000) {
      return {
        status: 'warning',
        label: `Sắp tới giờ · ${formatMmSs(ticket.dueAt - now)}`,
        elapsedMinutes: waitMinutes,
        progressPercent: 80,
      }
    }
  } else {
    if (waitMinutes >= 10) {
      return {
        status: 'late',
        label: `Chờ quá lâu · ${formatMmSs(waitMs)}`,
        elapsedMinutes: waitMinutes,
        progressPercent: 100,
      }
    }
    if (waitMinutes >= 7) {
      return {
        status: 'warning',
        label: `Chờ gần 10p · ${formatMmSs(waitMs)}`,
        elapsedMinutes: waitMinutes,
        progressPercent: 75,
      }
    }
  }

  return {
    status: 'normal',
    label: `Chờ nấu · ${formatMmSs(waitMs)}`,
    elapsedMinutes: waitMinutes,
    progressPercent: 20,
  }
}

export type TicketPriorityLevel = 'normal' | 'high' | 'urgent' | 'remake'

export function getTicketPriorityMeta(priority?: number): {
  level: TicketPriorityLevel
  value: number
  label: string
  className: string
} {
  const value = Math.max(0, priority ?? 0)
  if (value >= 900) {
    return {
      level: 'remake',
      value,
      label: `Làm lại · ${value}`,
      className: 'border border-rose-300 bg-rose-50 text-rose-800 font-extrabold',
    }
  }
  if (value >= 50) {
    return {
      level: 'urgent',
      value,
      label: `Khẩn · ${value}`,
      className: 'border border-orange-300 bg-orange-100 text-orange-900 font-extrabold',
    }
  }
  if (value > 0) {
    return {
      level: 'high',
      value,
      label: `Ưu tiên · ${value}`,
      className: 'border border-amber-300 bg-amber-50 text-amber-900 font-bold',
    }
  }
  return {
    level: 'normal',
    value,
    label: 'Thường · 0',
    className: 'border border-slate-200 bg-slate-50 text-slate-600 font-medium',
  }
}

