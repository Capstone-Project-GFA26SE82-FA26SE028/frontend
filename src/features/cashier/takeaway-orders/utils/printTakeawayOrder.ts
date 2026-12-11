import { formatCurrency } from '../../../../utils/currency'
import type { CashierTakeawayOrder } from '../types/types'

export async function printTakeawayOrder(order: CashierTakeawayOrder) {
  const frame = document.createElement('iframe')
  frame.title = 'Bản in phiếu đơn mang đi'
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0'
  frame.srcdoc = `<!doctype html><html lang="vi"><meta charset="utf-8">
    <title>Phiếu đơn mang đi</title>
    <style>
      @page { margin: 8mm; }
      body { max-width: 360px; margin: auto; font: 13px Arial, sans-serif; overflow-wrap: anywhere; }
      h1, header { text-align: center; }
      h1 { font-size: 18px; }
      table { width: 100%; border-collapse: collapse; }
      th, td { padding: 7px 3px; border-bottom: 1px solid #ccc; text-align: left; }
      th:last-child, td:last-child { text-align: right; white-space: nowrap; }
      tr { break-inside: avoid; }
      small { display: block; margin-top: 3px; }
      footer { display: flex; justify-content: space-between; gap: 8px; padding-top: 10px; break-inside: avoid; }
    </style><body></body></html>`

  try {
    await new Promise<void>((resolve, reject) => {
      frame.onload = () => resolve()
      frame.onerror = () => reject(new Error('Không thể mở bản in.'))
      document.body.append(frame)
    })
    const printWindow = frame.contentWindow
    if (!printWindow) throw new Error('Không thể mở bản in.')

    const doc = printWindow.document
    const header = doc.createElement('header')
    const heading = doc.createElement('h1')
    heading.textContent = 'PHIẾU ĐƠN MANG ĐI'
    header.append(heading)
    for (const value of [
      order.orderNumber,
      order.pickupName,
      order.fulfillmentType === 'Delivery' && order.deliveryAddress ? `Giao tới: ${order.deliveryAddress}` : null,
      new Date(order.createdAt).toLocaleString('vi-VN'),
    ]) {
      if (!value) continue
      const text = doc.createElement('div')
      text.textContent = value
      header.append(text)
    }

    const table = doc.createElement('table')
    const headingRow = table.createTHead().insertRow()
    for (const label of ['Tên món', 'SL', 'Thành tiền']) {
      const cell = doc.createElement('th')
      cell.scope = 'col'
      cell.textContent = label
      headingRow.append(cell)
    }
    const rows = table.createTBody()
    for (const item of order.items) {
      const row = rows.insertRow()
      const name = row.insertCell()
      name.textContent = item.nameSnapshot
      for (const text of [...item.options.map((option) => `${option.quantity} × ${option.name}`), item.note]) {
        if (!text) continue
        const detail = doc.createElement('small')
        detail.textContent = text
        name.append(detail)
      }
      row.insertCell().textContent = String(item.quantity)
      row.insertCell().textContent = formatCurrency(item.lineTotal)
    }

    if (order.fulfillmentType === 'Delivery' && (order.deliveryFee ?? 0) > 0) {
      const feeRow = rows.insertRow()
      feeRow.insertCell().textContent = 'Phí giao hàng Lalamove'
      feeRow.insertCell().textContent = '1'
      feeRow.insertCell().textContent = formatCurrency(order.deliveryFee ?? 0)
    }

    const footer = doc.createElement('footer')
    const total = doc.createElement('strong')
    total.textContent = formatCurrency(order.totalAmount)
    footer.append('Đã thanh toán', total)
    doc.body.append(header, table, footer)
    printWindow.onafterprint = () => frame.remove()
    printWindow.focus()
    printWindow.print()
  } catch (error) {
    frame.remove()
    throw error
  }
}
