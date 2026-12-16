import type { BillingEntry } from '../types/types'
import { entryKey, money, tableName } from '../utils/billingDisplay'

const paidTime = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Asia/Ho_Chi_Minh',
})

export function PaidBillTable({
  entries,
  selected,
  onSelect,
}: {
  entries: BillingEntry[]
  selected?: BillingEntry | null
  onSelect: (key: string) => void
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table aria-label="Hóa đơn đã thanh toán" className="w-full text-left text-sm">
        <thead className="bg-slate-100 text-slate-600">
          <tr>
            <th scope="col" className="px-3 py-3">Bàn</th>
            <th scope="col" className="px-3 py-3">Mã hóa đơn</th>
            <th scope="col" className="px-3 py-3">Thanh toán lúc</th>
            <th scope="col" className="whitespace-nowrap px-3 py-3 text-right">Đã thu</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {entries.map((entry) => {
            const key = entryKey(entry)
            const areas = [...new Set(entry.tables.map((table) => table.areaName))]
            const date = entry.paidAt ? new Date(entry.paidAt) : null

            return (
              <tr key={key} className={selected === entry ? 'bg-emerald-50' : 'hover:bg-slate-50'}>
                <th scope="row" className="px-3 py-3 text-slate-900">
                  {tableName(entry)}
                  <span className="block text-xs font-normal text-slate-500">
                    {areas.join(' · ')}
                  </span>
                </th>
                <td className="px-3 py-2">
                  <button
                    type="button"
                    aria-pressed={selected === entry}
                    onClick={() => onSelect(key)}
                    className="min-h-10 break-all rounded-md px-1 text-left font-medium text-emerald-800 hover:underline focus-visible:outline-emerald-700"
                  >
                    {entry.billCode || entry.billId || 'Xem hóa đơn'}
                  </button>
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                  {date && !Number.isNaN(date.getTime()) ? paidTime.format(date) : '—'}
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums text-slate-900">
                  {entry.totalAmount === null ? '—' : money.format(entry.totalAmount)}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
