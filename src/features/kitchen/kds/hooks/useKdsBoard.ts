import { useState } from 'react'
import { useKds } from './useKds'
import { useClock } from './useClock'
import { formatOrderCode, getTicketTimeUrgency, matches } from '../utils/format'
import { groupKdsOrders } from '../utils/orders'
import type { Ticket, Status } from '../types'

export function useKdsBoard() {
  const { state, tickets, tasks, run, pending } = useKds()
  const now = useClock()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [activeColumn, setActiveColumn] = useState<'all' | Status>('all')
  const [sort, setSort] = useState('Needs attention')
  const [focus, setFocus] = useState(false)
  const [selected, setSelected] = useState('')
  const [recipeId, setRecipeId] = useState('')
  const [notice, setNotice] = useState('')
  const active = tickets.filter((t) =>
    ['Pending', 'Cooking', 'Ready', 'Hold'].includes(t.status),
  )
  const urgencyRank = { normal: 0, warning: 1, late: 2 }
  const ticketUrgency = new Map(active.map((ticket) => [
    ticket.id,
    urgencyRank[getTicketTimeUrgency(ticket, now, !!ticket.dueAt && now >= ticket.dueAt).status],
  ]))
  const late = (ticket: Ticket) => ticketUrgency.get(ticket.id) === urgencyRank.late
  const dishNames = new Map(state.dishes.map((dish) => [dish.id, dish.name]))
  const orders = groupKdsOrders(active)
  const shown = orders
    .map((order) => ({
      ...order,
      urgency: Math.max(...order.lines.map((line) => ticketUrgency.get(line.id) ?? 0)),
      priority: Math.max(...order.lines.map((line) => line.priority ?? 0)),
      readyAt: Math.min(...order.lines.map((line) => line.finished ?? line.created)),
    }))
    .filter(
      (t) =>
        (filter !== 'VIP priority' || t.vip) &&
        (filter !== 'Long wait' || t.lines.some(late)) &&
        matches(
          `${t.id} ${formatOrderCode(t.id, t.lines.find((line) => line.tableCode)?.tableCode)} ${t.lines.map((line) => `${line.id} ${dishNames.get(line.dishId) ?? ''}`).join(' ')}`,
          query,
        ),
    )
    .sort(
      (a, b) =>
        a.status.localeCompare(b.status) ||
        (sort === 'Needs attention' && a.status === 'Ready' && b.status === 'Ready' ? a.readyAt - b.readyAt : 0) ||
        (sort === 'Needs attention' ? b.urgency - a.urgency || b.priority - a.priority : 0) ||
        (sort === 'VIP first' ? Number(b.vip) - Number(a.vip) : 0) ||
        a.created - b.created ||
        a.id.localeCompare(b.id),
    )
  const selectedTicket = tickets.find((t) => t.id === selected)
  const selectedDish = state.dishes.find((r) => r.id === selectedTicket?.dishId)
  const selectedTaskChannel = tasks.find((t) => t.kitchenTaskId === selected)?.channel
  const recipeDish = state.dishes.find((r) => r.id === recipeId)
  const act = async (t: Ticket) => {
    if (t.status !== 'Pending' && t.status !== 'Cooking') return
    const success = await run({
      type: 'transition',
      id: t.id,
      status: t.status === 'Pending' ? 'Cooking' : 'Ready',
    })
    setNotice(
      success
        ? `${t.order} · ${state.dishes.find((r) => r.id === t.dishId)?.name}: ${t.status === 'Pending' ? 'đã bắt đầu nấu' : 'đã sẵn sàng phục vụ'}.`
        : 'Không thể đổi trạng thái. Vui lòng kiểm tra thông báo lỗi và thử lại.',
    )
  }
  return {
    state,
    now,
    query,
    setQuery,
    filter,
    setFilter,
    activeColumn,
    setActiveColumn,
    sort,
    setSort,
    focus,
    setFocus,
    selected,
    setSelected,
    recipeId,
    setRecipeId,
    notice,
    setNotice,
    active,
    late,
    orders,
    shown,
    selectedTicket,
    selectedDish,
    selectedTaskChannel,
    recipeDish,
    pending,
    run,
    act,
  }
}
