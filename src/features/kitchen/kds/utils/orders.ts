import type { KitchenBatch, Ticket } from '../types'

export const BATCH_LATE_THRESHOLD_MS = 10 * 60_000

export function groupKdsOrders(tickets: Ticket[]) {
  const groups = new Map<string, Ticket[]>()
  for (const ticket of tickets) {
    if (!['Pending', 'Cooking', 'Ready', 'Hold'].includes(ticket.status))
      continue
    const key = `${ticket.status}:${ticket.order}`
    const lines = groups.get(key) || []
    lines.push(ticket)
    groups.set(key, lines)
  }
  return [...groups.values()].map((lines) => ({
    id: lines[0].order,
    lines,
    created: Math.min(...lines.map((t) => t.created)),
    vip: lines.some((t) => t.vip),
    // Split mixed orders across lanes so held dishes never disappear behind active ones.
    status: lines[0].status,
  }))
}

export function sortKdsTickets(tickets: Ticket[]) {
  return [...tickets].sort(
    (a, b) => a.created - b.created || a.id.localeCompare(b.id),
  )
}

function parseQueuedAt(value?: string): number | null {
  if (!value) return null
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : null
}

export function getBatchUrgency(batch: KitchenBatch, now: number) {
  const timestamps = batch.tasks
    .map((task) => parseQueuedAt(task.queuedAt))
    .filter((value): value is number => value !== null)
  const earliestQueuedAt = timestamps.length > 0 ? Math.min(...timestamps) : null
  const waitMs = earliestQueuedAt !== null ? Math.max(0, now - earliestQueuedAt) : 0
  const waitMinutes = Math.floor(waitMs / 60_000)
  const isLate = earliestQueuedAt !== null && waitMs >= BATCH_LATE_THRESHOLD_MS
  return { earliestQueuedAt, waitMinutes, isLate }
}
