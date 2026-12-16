import { PaidBillTable } from './PaidBillTable'
import { useState } from 'react'
import type { BillingEntry } from '../types/types'
import type { useTableBillingList } from '../hooks/useTableBillingList'
import { Icon } from '../../../../components/Icon/Icon'
import { Pagination } from '../../../../components/Pagination/Pagination'
import { cashShiftError } from '../../shifts/api/cashShiftApi'
import type { useTableBilling } from '../hooks/useTableBilling'
import {
  entryKey,
  money,
  tableName,
} from '../utils/billingDisplay'

const tableCardStyles = {
  unpaid: { label: 'Chờ thanh toán', colors: 'border-amber-300 bg-amber-50 text-amber-900' },
  unbilled: { label: 'Chờ lập hóa đơn', colors: 'border-sky-300 bg-sky-50 text-sky-900' },
  serving: { label: 'Đang phục vụ', colors: 'border-slate-300 bg-white text-slate-700' },
}

function getTableStatus(entry?: BillingEntry) {
  if (!entry) return 'serving'
  return entry.billId ? 'unpaid' : 'unbilled'
}

export function BillingTableList({
  model,
  searchInput,
  counter,
}: {
  counter: ReturnType<typeof useTableBillingList>
  model: ReturnType<typeof useTableBilling>
  searchInput: RefObject<HTMLInputElement | null>
}) {
  const {
    tab,
    setTab,
    input,
    setInput,
    search,
    areaId,
    setAreaId,
    page,
    selected,
    setSelectedKey,
    list,
    areas,
    data,
    groups,
    lastPage,
    changePage,
  } = model
  const [status, setStatus] = useState<keyof typeof tableCardStyles | 'all'>('all')
  const incomingBills = counter.bills.data ?? new Map<string, BillingEntry>()
  const billedSessions = new Set([...incomingBills.values()].flatMap((entry) =>
    [entry.tableSessionId, ...(entry.tableSessionIds ?? [])],
  ))
  const sessions = [
    ...[...incomingBills].map(([id, entry]) => ({ id, tables: entry.tables, entry })),
    ...[...(counter.tables.data ?? [])]
      .filter(([id]) => !billedSessions.has(id))
      .map(([id, tables]) => ({ id, tables, entry: undefined })),
  ]
  const term = input.trim().toLowerCase()
  const visibleSessions = sessions.filter(({ tables, entry }) =>
    (status === 'all' || getTableStatus(entry) === status) &&
    (!areaId || tables.some((table) => table.areaId === areaId)) &&
    (!term || tables.some((table) => table.tableCode.toLowerCase().includes(term)) ||
      entry?.billCode?.toLowerCase().includes(term)),
  )
  const areaOptions = new Map(areas.data)
  if (counter.active) {
    for (const { tables } of sessions) {
      for (const table of tables) areaOptions.set(table.areaId, table.areaName)
    }
  }

  return (
    <section className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <header className="flex flex-wrap items-center justify-between gap-x-4 border-b border-slate-100 px-4">
        <div className="flex gap-4">
          {(['incoming', 'paid'] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={tab === value}
              className="border-b-2 border-transparent py-4 text-sm font-semibold text-slate-500 aria-pressed:border-emerald-700 aria-pressed:text-emerald-800"
              onClick={() => {
                counter.select()
                setTab(value)
                setStatus('all')
                setAreaId('')
                changePage(1)
              }}
            >
              {value === 'incoming' ? 'Bàn & hóa đơn' : 'Đã thanh toán'}
              {!counter.active && tab === value && value === 'paid' && data && (
                <span className="ml-2 rounded-lg bg-emerald-50 px-2 py-1 text-xs">
                  {data.totalCount}
                </span>
              )}
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-label="Làm mới danh sách bàn và hóa đơn"
          title="Làm mới"
          className="ml-auto grid size-9 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-50"
          disabled={counter.active ? counter.tables.isFetching || counter.bills.isFetching : list.isFetching || areas.isFetching}
          onClick={() => {
            if (counter.active) {
              void counter.tables.refetch()
              void counter.bills.refetch()
              return
            }
            void list.refetch()
            void areas.refetch()
          }}
        >
          <Icon name="refresh" size={16} />
        </button>
      </header>
      <div className="space-y-3 border-b border-slate-100 p-4">
        <div className="flex items-center gap-2">
          <label className="relative block min-w-0 flex-1">
            <Icon
              name="search"
              size={17}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
            />
            <input
              ref={searchInput}
              aria-label="Tìm bàn hoặc mã hóa đơn"
              type="search"
              maxLength={50}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Tìm bàn, mã hóa đơn…"
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pr-3 pl-9 text-sm outline-none focus:border-emerald-500 lg:pr-12"
            />
            <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 text-xs text-slate-400 lg:block">
              F2
            </kbd>
          </label>
          {counter.active && (
            <select
              aria-label="Trạng thái bàn"
              className="h-11 w-[8.5rem] shrink-0 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 focus:border-emerald-500 focus:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500/30 sm:w-44"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as typeof status)
                counter.select()
              }}
            >
              <option value="all">Tất cả trạng thái</option>
              {Object.entries(tableCardStyles).map(([value, { label }]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {[['', 'Tất cả khu vực'], ...areaOptions].map(([id, name]) => (
            <button
              key={id}
              type="button"
              aria-pressed={areaId === id}
              className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium aria-pressed:bg-emerald-700 aria-pressed:text-white"
              onClick={() => {
                counter.select()
                setAreaId(id)
                changePage(1)
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="min-h-0 flex-1 space-y-5 bg-slate-50/70 p-3 sm:p-4 lg:overflow-y-auto lg:overscroll-contain">
        {counter.active ? (
          <>
            {(counter.tables.isPending || counter.bills.isPending) && <p role="status">Đang tải danh sách…</p>}
            {counter.tables.isError && <p role="alert" className="text-sm text-rose-700">{cashShiftError(counter.tables.error)}</p>}
            {counter.bills.isError && <p role="alert" className="text-sm text-rose-700">{cashShiftError(counter.bills.error)}</p>}
            {counter.tables.isSuccess && counter.bills.isSuccess && visibleSessions.length === 0 && (
              <p className="py-8 text-center text-sm text-slate-500">
                {input.trim() || areaId || status !== 'all' ? 'Không tìm thấy bàn phù hợp.' : 'Chưa có bàn đang phục vụ.'}
              </p>
            )}
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,8rem),1fr))] gap-3">
              {counter.bills.isSuccess && visibleSessions.map(({ id, tables, entry }) => {
                const state = getTableStatus(entry)
                const { label, colors } = tableCardStyles[state]
                return (
                  <li key={id} className="min-w-0">
                    <button
                      type="button"
                      aria-pressed={counter.sessionId === id || (!!entry && counter.selected === entry)}
                      onClick={() => counter.select(id)}
                      className={`flex min-h-20 w-full flex-col items-center justify-center rounded-2xl border px-3 py-2 text-center hover:brightness-95 aria-pressed:ring-2 aria-pressed:ring-emerald-700 aria-pressed:ring-offset-2 ${colors}`}
                    >
                      <span className="text-lg font-bold text-slate-900">{entry ? tableName(entry) : tables.map((table) => table.tableCode).join(' · ')}</span>
                      <span className="text-xs font-medium">{label}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </>
        ) : (
          <>
        {list.isPending && <p role="status">Đang tải danh sách…</p>}
        {list.isError && (
          <p role="alert" className="text-sm text-rose-700">
            {cashShiftError(list.error)}
          </p>
        )}
        {data && page > lastPage && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => changePage(lastPage)}
          >
            Về trang {lastPage}
          </button>
        )}
        {data && page <= lastPage && !data.items.length && (
          <p className="py-8 text-center text-sm text-slate-500">
            {search || areaId
              ? 'Không tìm thấy kết quả.'
              : 'Chưa có hóa đơn trong danh sách này.'}
          </p>
        )}
        {tab === 'paid' ? (
          !!data?.items.length && (
            <PaidBillTable entries={data.items} selected={selected} onSelect={setSelectedKey} />
          )
        ) : [...groups].map(([name, entries]) => (
          <div key={name}>
            <h2 className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-slate-700">
              <Icon name="pin" size={16} />
              {name}
              <span className="rounded-full bg-slate-200/60 px-2 py-0.5 text-xs font-medium text-slate-600">{entries.length}</span>
            </h2>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,8rem),1fr))] gap-3">
              {entries.map((entry) => (
                <li key={entryKey(entry)} className="min-w-0">
                  <button
                    type="button"
                    aria-pressed={selected === entry}
                    onClick={() => setSelectedKey(entryKey(entry))}
                    className={`flex min-h-20 w-full min-w-0 items-center justify-center rounded-2xl border px-4 py-3 text-center transition-colors hover:border-emerald-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 aria-pressed:border-emerald-600 aria-pressed:ring-1 aria-pressed:ring-emerald-600 border-amber-200 bg-amber-50`}
                  >
                    <span className="block break-words text-xl font-bold leading-tight text-slate-900">
                      {tableName(entry)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
          </>
        )}
      </div>
      {data && (
        <footer className="border-t border-slate-100">
          <p className="px-4 py-3 text-sm text-slate-600">
            {tab === 'paid' ? 'Đã thu' : 'Cần thu'}{' '}
            <strong>
              {money.format(data.totalAmount ?? data.knownTotalAmount)}
            </strong>
            {data.unbilledCount > 0 && (
              <span> · {data.unbilledCount} yêu cầu chưa có hóa đơn</span>
            )}
          </p>
          {!counter.active && lastPage > 1 && page <= lastPage && (
            <Pagination
              total={data.totalCount}
              size={data.pageSize}
              page={data.page}
              onPage={changePage}
            />
          )}
        </footer>
      )}
    </section>
  )
}
import type { RefObject } from 'react'
