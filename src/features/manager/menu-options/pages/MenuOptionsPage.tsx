import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppSelector } from '../../../../app/hooks'
import { Icon } from '../../../../components/Icon/Icon'
import { PageHeading } from '../../../../components/PageHeading/PageHeading'
import { Panel } from '../../../../components/Panel/Panel'
import { SearchField } from '../../../../components/SearchField/SearchField'
import { Pagination, PAGE_SIZE } from '../../../../components/Pagination/Pagination'
import { ItemViewToggle } from '../../dishes/components/ItemViewToggle'
import { tableClass } from '../../dishes/constants/styles'
import { MenuOptionDialog } from '../components/MenuOptionDialog'
import { useMenuOptions } from '../hooks/useMenuOptions'
import type { Mode, Row } from '../types/menuOption'
import { title, menuOptionError } from '../utils/menuOptions'

const control = 'min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 sm:w-48'
const secondary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40'
const statuses: Record<string, string> = { Available: 'Đang bán', OutOfStock: 'Hết hàng', Inactive: 'Ngừng bán' }
const money = (amount: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount)

function StatusBadge({ value }: { value?: string }) {
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${value === 'Available' ? 'bg-emerald-50 text-emerald-700' : value === 'OutOfStock' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-500'}`}>{statuses[value ?? ''] ?? 'Chưa cập nhật'}</span>
}

export function MenuOptionsPage() {
  const user = useAppSelector((s) => s.auth.session?.user)
  const scope = user?.userId + ':' + user?.restaurantId
  return <OptionsWorkspace key={scope} scope={scope} />
}

function OptionsWorkspace({ scope }: { scope: string }) {
  const model = useMenuOptions(scope)
  const { mode, setMode, itemId, setItemId, dialog, groups, items, records, source, mutation, id, groupName, name, open, showList } = model
  const [search, setSearch] = useState('')
  const [group, setGroup] = useState('')
  const [status, setStatus] = useState('')
  const [view, setView] = useState<'card' | 'list'>('list')
  const [page, setPage] = useState(1)
  const filtered = (source.data ?? []).filter((row) =>
    `${name(row)} ${groupName(row) ?? ''}`.toLocaleLowerCase('vi').includes(search.trim().toLocaleLowerCase('vi')) &&
    (mode !== 'options' || ((!group || row.optionGroupId === group) && (!status || row.availability === status))),
  )
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)))
  const rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
  const queries = [groups, ...(mode === 'links' ? [items] : []), ...(showList && mode !== 'groups' ? [records] : [])]
  const failed = queries.find((query) => query.isError)
  const pending = queries.some((query) => query.isPending)
  const addLabel = mode === 'links' ? 'Gán nhóm vào món' : mode === 'groups' ? 'Thêm nhóm tùy chọn' : 'Thêm tùy chọn'

  function viewGroup(row: Row) {
    mutation.reset()
    setMode('options')
    setGroup(row.optionGroupId)
    setSearch('')
    setStatus('')
    setPage(1)
  }

  function actions(row: Row) {
    return (
      <div className="flex flex-wrap justify-end gap-2">
        {mode !== 'options' && <button className={secondary} onClick={() => viewGroup(row)}>Xem tùy chọn<Icon name="chevron" size={16} /></button>}
        {mode === 'options' && <Link className={secondary} to={`/manager/recipes?optionId=${row.optionId}`}>Công thức</Link>}
        <button className={secondary} aria-label={`Sửa ${name(row)}`} disabled={mutation.isPending} onClick={() => open('save', row)}><Icon name="edit" size={16} /></button>
        {mode === 'options' && (
          <select className={`${control} sm:w-36`} aria-label={`Trạng thái ${name(row)}`} value={row.availability ?? ''} disabled={mutation.isPending} onChange={(e) => mutation.mutate({ method: 'patch', url: `/options/${row.optionId}/status`, body: { availability: e.target.value } })}>
            {!row.availability && <option value="" disabled>Trạng thái</option>}
            {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        )}
        <button className={`${secondary} text-rose-600 hover:bg-rose-50`} aria-label={`${mode === 'links' ? 'Gỡ' : 'Xóa'} ${name(row)}`} disabled={mutation.isPending} onClick={() => open('delete', row)}>{mode === 'links' ? 'Gỡ nhóm' : 'Xóa'}</button>
      </div>
    )
  }

  function identity(row: Row) {
    return (
      <div className="flex min-w-48 items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><Icon name="settings" size={22} /></span>
        <div>
          {mode === 'options' ? <p className="font-semibold text-slate-800">{name(row)}</p> : (
            <button
              className="rounded text-left font-semibold text-emerald-800 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-600"
              aria-label={`Xem tùy chọn trong nhóm ${name(row)}`}
              onClick={() => viewGroup(row)}
            >
              {name(row)}
            </button>
          )}
          <p className="mt-1 text-sm text-slate-500">{mode === 'options' ? groupName(row) : mode === 'links' ? 'Nhóm tùy chọn áp dụng cho món' : 'Bấm vào tên nhóm để xem các tùy chọn'}</p>
        </div>
      </div>
    )
  }

  return (
    <>
      <PageHeading eyebrow="Thực đơn và giá bán" title="Tùy chọn món" description="Quản lý nhóm tùy chọn, phụ thu và số lượng được chọn cho từng món." action={<button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-40" disabled={!showList || pending || !!failed || mutation.isPending} onClick={() => open('save')}><Icon name="plus" size={18} />{addLabel}</button>} />
      <nav aria-label="Tùy chọn món" className="mb-5 flex gap-1 overflow-x-auto rounded-xl border border-slate-200/70 bg-white p-1">
        {(Object.keys(title) as Mode[]).map((value) => <button key={value} aria-pressed={mode === value} className={`min-h-11 whitespace-nowrap rounded-lg px-5 py-3 text-sm font-semibold ${mode === value ? 'bg-emerald-50 text-emerald-800' : 'text-slate-500 hover:bg-slate-50'}`} onClick={() => { mutation.reset(); setMode(value); setSearch(''); setGroup(''); setStatus(''); setPage(1) }}>{title[value]}</button>)}
      </nav>
      {mode === 'options' && group && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <button className={secondary} onClick={() => { setMode('groups'); setGroup(''); setSearch(''); setStatus(''); setPage(1); mutation.reset() }}>
            <Icon name="chevron" size={16} className="rotate-180" />Tất cả nhóm
          </button>
          <p className="text-sm text-slate-600">Tùy chọn trong nhóm <strong className="text-emerald-800">{groups.data?.find((row) => row.optionGroupId === group)?.optionGroupName ?? 'đã chọn'}</strong></p>
        </div>
      )}
      <Panel>
        <div className="flex flex-wrap gap-3 border-b border-slate-100 p-4">
          <SearchField value={search} onChange={(value) => { setSearch(value); setPage(1) }} placeholder={mode === 'options' ? 'Tìm theo tên tùy chọn hoặc nhóm…' : 'Tìm theo tên nhóm tùy chọn…'} />
          {mode === 'links' && <select className={control} aria-label="Món áp dụng" value={itemId} onChange={(e) => { setItemId(e.target.value); setPage(1); mutation.reset() }}><option value="">Chọn món áp dụng</option>{items.data?.map((item) => <option key={item.itemId} value={item.itemId}>{item.itemName}</option>)}</select>}
          {mode === 'options' && <><select className={control} aria-label="Lọc theo nhóm tùy chọn" value={group} onChange={(e) => { setGroup(e.target.value); setPage(1) }}><option value="">Tất cả nhóm tùy chọn</option>{groups.data?.map((row) => <option key={row.optionGroupId} value={row.optionGroupId}>{row.optionGroupName}</option>)}</select><select className={control} aria-label="Lọc theo tình trạng bán" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}><option value="">Tất cả trạng thái</option>{Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></>}
          <button className={secondary} aria-label="Làm mới tùy chọn món" disabled={queries.some((query) => query.isFetching)} onClick={() => { queries.forEach((query) => void query.refetch()) }}><Icon name="activity" size={18} /></button>
          <ItemViewToggle view={view} onChange={setView} />
        </div>
        {failed ? <div role="alert" className="space-y-4 p-8 text-center"><p className="text-sm text-rose-700">{menuOptionError(failed.error)}</p><button className={secondary} onClick={() => void failed.refetch()}>Thử lại</button></div> : pending ? <p role="status" className="p-12 text-center text-slate-500">Đang tải…</p> : !showList ? <div className="px-5 py-14 text-center"><Icon name="utensils" size={32} className="mx-auto text-emerald-600" /><h2 className="mt-4 font-semibold">Chọn món để quản lý nhóm tùy chọn</h2><p className="mt-2 text-sm text-slate-500">Gán nhóm và thiết lập số lượng lựa chọn cho từng món ăn.</p></div> : !filtered.length ? <div className="px-5 py-14 text-center"><h2 className="font-semibold">Không tìm thấy kết quả</h2><p className="mt-2 text-sm text-slate-500">Thêm bản ghi mới hoặc đổi bộ lọc để xem kết quả.</p></div> : view === 'list' ? (
          <div className="overflow-x-auto">
            <table className={tableClass} aria-label={title[mode]}>
              <thead className="bg-slate-50/70"><tr><th>{mode === 'options' ? 'Tùy chọn' : 'Nhóm tùy chọn'}</th>{mode === 'options' && <><th>Phụ thu</th><th>Tình trạng bán</th></>}{mode === 'links' && <><th>Chọn tối thiểu</th><th>Chọn tối đa</th></>}<th className="text-right">Thao tác</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{rows.map((row) => <tr key={id(row)} className="hover:bg-emerald-50/30"><td>{identity(row)}</td>{mode === 'options' && <><td className="whitespace-nowrap">{money(row.extraPrice ?? 0)}</td><td><StatusBadge value={row.availability} /></td></>}{mode === 'links' && <><td>{row.minSelection ?? 0}</td><td>{row.maxSelection ?? 0}</td></>}<td>{actions(row)}</td></tr>)}</tbody>
            </table>
          </div>
        ) : <div className="grid gap-4 p-4 md:grid-cols-2 xl:grid-cols-3">{rows.map((row) => <article key={id(row)} className="flex flex-col gap-5 rounded-2xl border border-slate-200 p-5 transition-colors hover:border-emerald-200">{identity(row)}{mode === 'options' && <div className="flex items-center justify-between gap-3"><span className="font-semibold">{money(row.extraPrice ?? 0)}</span><StatusBadge value={row.availability} /></div>}{mode === 'links' && <p className="text-sm text-slate-500">Chọn từ {row.minSelection ?? 0} đến {row.maxSelection ?? 0} tùy chọn</p>}<div className="mt-auto border-t border-slate-100 pt-4">{actions(row)}</div></article>)}</div>}
        {!dialog && mutation.isError && <p role="alert" className="px-4 py-3 text-sm text-rose-700">{menuOptionError(mutation.error)}</p>}
        {showList && !pending && !failed && <Pagination total={filtered.length} page={currentPage} onPage={setPage} />}
      </Panel>
      <MenuOptionDialog model={model} />
    </>
  )
}
