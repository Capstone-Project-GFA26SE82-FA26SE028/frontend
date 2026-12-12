import type { CashierBill } from '../types/types'
import type { JointBillPreviewLine } from '../types/jointBill'

type SummaryLine = {
  billLineId: string
  tableSessionRef?: string | null
  sourceTableCode?: string | null
  sourceTableCodes?: string[]
  comboGroupRef?: string | null
  item: CashierBill['items'][number]['item']
  quantity: number
  returnedQuantity?: number
  unitPriceSnapshot: number
  lineTotal: number | null
}

function groupBillItems(items: SummaryLine[], combineTables = false) {
  const groups = new Map<string, SummaryLine>()
  for (const line of items) {
    const options = (line.item.options ?? [])
      .map(({ optionId, quantity, extraPrice }) => JSON.stringify([optionId, quantity, extraPrice]))
      .sort()
    const key = line.lineTotal !== null && line.item.itemId && !line.comboGroupRef
      ? JSON.stringify([
        combineTables ? null : [line.tableSessionRef, line.sourceTableCode, line.item.status],
        line.item.itemId, line.item.name, line.unitPriceSnapshot, options,
      ])
      : line.billLineId

    const group = groups.get(key)
    if (group) {
      group.quantity += line.quantity
      if (line.sourceTableCode && !group.sourceTableCodes?.includes(line.sourceTableCode)) {
        group.sourceTableCodes?.push(line.sourceTableCode)
      }
      group.returnedQuantity = (group.returnedQuantity ?? 0) + (line.returnedQuantity ?? 0)
      if (group.lineTotal !== null && line.lineTotal !== null) group.lineTotal += line.lineTotal
    } else {
      groups.set(key, { ...line, sourceTableCodes: line.sourceTableCode ? [line.sourceTableCode] : [] })
    }
  }
  return [...groups.values()]
}

export function BillSummary({
  bill,
  paid,
  preview = false,
  previewItems,
  combineReceiptItems = false,
}: {
  bill: CashierBill
  paid: boolean
  preview?: boolean
  previewItems?: JointBillPreviewLine[]
  combineReceiptItems?: boolean
}) {
  const money = new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: bill.currency || 'VND',
  })
  const cashierWarnings = bill.warnings.filter(
    (warning) => warning !== 'Dữ liệu giá vốn nguyên liệu không khả dụng. Không thể tính toán giá vốn và lợi nhuận đầy đủ.',
  )
  const billItemsByOrder = new Map(bill.items.map((line) => [line.orderItemRef, line]))
  const lines = groupBillItems(previewItems?.map((line) => ({
    billLineId: line.orderItemId,
    tableSessionRef: line.tableSessionId,
    comboGroupRef: billItemsByOrder.get(line.orderItemId)?.comboGroupRef,
    item: line.item,
    sourceTableCode: line.sourceTableCode,
    quantity: line.isBillable ? (line.billableQuantity ?? line.quantity) : line.quantity,
    returnedQuantity: line.returnedQuantity,
    unitPriceSnapshot: line.unitPrice,
    lineTotal: line.isBillable ? line.billableLineTotal : null,
  })) ?? bill.items.map((line) => ({ ...line, returnedQuantity: line.item.returnedQuantity })), combineReceiptItems)
  function renderItems(rows: SummaryLine[], forReceipt: boolean, showTable: boolean) {
    return (
        <table data-receipt={forReceipt || undefined} className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 text-xs font-medium uppercase tracking-wide text-slate-500">
            <tr>
              <th scope="col" className="py-2">
                Tên món
              </th>
              <th scope="col" className="px-2 text-center">
                SL
              </th>
              <th scope="col" className="text-right">
                Thành tiền
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((line) => (
              <tr key={line.billLineId}>
                <td className="py-2.5">
                  <p className="wrap-anywhere font-medium">{line.item.name}</p>
                  {((showTable && line.sourceTableCode) || (preview && line.item.status)) && (
                    <p className="mt-0.5 text-xs text-slate-500">
                      {[
                        showTable && line.sourceTableCodes?.length && `Bàn ${line.sourceTableCodes.join(' · ')}`,
                        preview && (line.lineTotal === null ? 'Chờ xác nhận'
                          : line.item.status && (line.item.status === 'Served' ? 'Đã phục vụ' : 'Chưa phục vụ')),
                      ].filter(Boolean).join(' · ')}
                    </p>
                  )}
                  {line.item.options?.map((option) => (
                    <p key={option.optionId} className="mt-1 wrap-anywhere text-xs text-slate-500">
                      {option.name} × {option.quantity}
                    </p>
                  ))}
                  {!!line.returnedQuantity && <p className="mt-0.5 text-xs text-slate-500">Đã gọi {line.quantity + line.returnedQuantity} · Trả {line.returnedQuantity}</p>}
                </td>
                <td className="px-2 text-center tabular-nums">
                  {line.quantity}
                </td>
                <td className="whitespace-nowrap text-right font-medium tabular-nums">
                  {line.lineTotal === null
                    ? <span className="text-xs font-normal text-amber-800">Chưa tính tiền</span>
                    : money.format(line.lineTotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
    )
  }

  return (
    <>
      <div className="flex-1 overflow-x-auto px-4">
        {renderItems(lines, !combineReceiptItems, true)}
        {!!cashierWarnings.length && (
          <ul className="my-3 space-y-1 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
            {cashierWarnings.map((warning, index) => (
              <li key={index}>{warning}</li>
            ))}
          </ul>
        )}
      </div>
      {combineReceiptItems && (
        <div hidden>
          {renderItems(groupBillItems(bill.items.map((line) => ({ ...line, returnedQuantity: line.item.returnedQuantity })), true), true, false)}
        </div>
      )}
      <dl data-receipt className="space-y-1.5 border-t border-slate-200 bg-slate-50/50 p-4 text-xs text-slate-600 [&_dd]:tabular-nums [&_dt]:text-slate-400">
        <div className="flex justify-between gap-3">
          <dt>Tạm tính</dt>
          <dd>{money.format(bill.subTotal)}</dd>
        </div>
        {bill.discountAmount !== 0 && (
          <>
            <div className="flex justify-between gap-3">
              <dt>Giảm giá</dt>
              <dd>{money.format(-bill.discountAmount)}</dd>
            </div>
            {bill.adjustments?.map((adjustment) => (
              <div key={adjustment.billAdjustmentId} className="flex justify-between gap-3 pl-3 text-[11px] text-slate-500">
                <dt className="truncate">{adjustment.reason || adjustment.type}</dt>
                <dd>{money.format(-adjustment.amount)}</dd>
              </div>
            ))}
          </>
        )}
        <div className="flex justify-between gap-3">
          <dt>VAT</dt>
          <dd>{money.format(bill.vatAmount)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>Phí dịch vụ</dt>
          <dd>{money.format(bill.serviceAmount)}</dd>
        </div>
        {bill.roundingAdjustment !== 0 && (
          <div className="flex justify-between gap-3">
            <dt>Làm tròn</dt>
            <dd>{money.format(bill.roundingAdjustment)}</dd>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
          <dt className="text-sm font-semibold text-slate-700!">
            {preview ? 'Tổng dự kiến' : paid ? 'Đã thu' : 'Khách cần trả'}
          </dt>
          <dd className="text-2xl font-bold tracking-tight text-emerald-800">
            {money.format(bill.totalAmount)}
          </dd>
        </div>
      </dl>
    </>
  )
}
