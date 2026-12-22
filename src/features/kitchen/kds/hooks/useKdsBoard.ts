import { useState } from 'react'
import { useKds } from './useKds'
import { useClock } from './useClock'
import { getEffectiveTicketPriority, isTicketLate, matches } from '../utils/format'
import { groupKdsOrders } from '../utils/orders'
import type { Ticket, Status } from '../types'

export function useKdsBoard() {
  const { state, tickets, tasks, run, pending } = useKds()
  const now = useClock()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'All' | 'Long wait'>('All')
  const [activeColumn, setActiveColumn] = useState<'all' | Status>('all')
  const [selected, setSelected] = useState('')
  const [recipeId, setRecipeId] = useState('')
  const [notice, setNotice] = useState('')
  const active = tickets.filter((t) =>
    ['Pending', 'Cooking', 'Ready', 'Hold'].includes(t.status),
  )
  const late = (t: Ticket) => isTicketLate(t, now)
  const orders = groupKdsOrders(active)
  const lateCount = active.filter(late).length
  const handleSetFilter = (next: 'All' | 'Long wait') => {
    setFilter(next)
    if (next === 'Long wait') {
      setActiveColumn('all')
    }
  }
  const shownTickets = active
    .filter(
      (t) =>
        (activeColumn === 'all' || t.status === activeColumn) &&
        (filter !== 'Long wait' || late(t)) &&
        matches(
          `${t.tableCode ? `Bàn ${t.tableCode}` : ''} ${t.order} ${t.id} ${state.dishes.find((r) => r.id === t.dishId)?.name ?? ''}`,
          query,
        ),
    )
    .sort((a, b) => {
      const aLate = late(a)
      const bLate = late(b)
      const priorityDiff =
        getEffectiveTicketPriority(b, bLate) -
        getEffectiveTicketPriority(a, aLate)
      if (priorityDiff !== 0) return priorityDiff
      return a.created - b.created
    })
  const shown = orders.filter(
    (t) =>
      (filter !== 'Long wait' || t.lines.some(late)) &&
      matches(
        `${t.id} ${t.lines.map((line) => `${line.id} ${state.dishes.find((r) => r.id === line.dishId)?.name}`).join(' ')}`,
        query,
      ),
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
        ? ''
        : 'Không thể đổi trạng thái. Vui lòng kiểm tra thông báo lỗi và thử lại.',
    )
  }
  return {
    state,
    now,
    query,
    setQuery,
    filter,
    setFilter: handleSetFilter,
    activeColumn,
    setActiveColumn,
    selected,
    setSelected,
    recipeId,
    setRecipeId,
    notice,
    setNotice,
    active,
    late,
    lateCount,
    orders,
    shown,
    shownTickets,
    selectedTicket,
    selectedDish,
    selectedTaskChannel,
    recipeDish,
    pending,
    run,
    act,
  }
}
