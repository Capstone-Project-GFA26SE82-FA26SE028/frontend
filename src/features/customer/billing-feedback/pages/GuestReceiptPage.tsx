import { Icon } from '../../../../components/Icon/Icon'
import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { useAppSelector } from '../../../../app/hooks'
import { formatCurrency } from '../../../../utils/currency'
import { receiptError, submitGuestFeedback } from '../api/guestReceiptApi'
import { FeedbackForm } from '../components/FeedbackForm'
import { useGuestReceipt } from '../hooks/useGuestReceipt'
import type { GuestReceipt } from '../types/guestReceipt'

const paymentLabels: Record<string, string> = {
  CASH: 'Tiền mặt',
  PAYOS: 'Chuyển khoản PayOS',
  BANK_TRANSFER: 'Chuyển khoản',
}

function groupReceiptItems(items: GuestReceipt['items']) {
  const grouped = new Map<string, GuestReceipt['items'][number]>()
  for (const item of items) {
    const options = item.options.map(({ optionId, name, quantity, extraPrice }) =>
      JSON.stringify([optionId, name, quantity, extraPrice]),
    ).sort()
    const key = JSON.stringify([item.itemId, item.name, item.unitPrice, options])
    const existing = grouped.get(key)
    if (existing) {
      existing.quantity += item.quantity
      existing.lineTotal += item.lineTotal
    } else {
      grouped.set(key, { ...item })
    }
  }
  return [...grouped.values()]
}

export function GuestReceiptPage() {
  const { sessionId = '' } = useParams()
  return <GuestReceiptContent key={sessionId} sessionId={sessionId} />
}

function GuestReceiptContent({ sessionId }: { sessionId: string }) {
  const receipt = useGuestReceipt(sessionId)
  const tableCode = useAppSelector(({ customerSession }) =>
    customerSession.table?.tableSessionId === sessionId ? customerSession.table.tableCode : undefined,
  )
  const [selectedOrder, setSelectedOrder] = useState<string>()
  const client = useQueryClient()
  const feedback = useMutation({
    mutationFn: ({ orderRef, rating, comment }: { orderRef: string; rating: number; comment: string }) =>
      submitGuestFeedback(sessionId, orderRef, rating, comment, bill?.restaurantId),
    onSuccess: (_, { orderRef }) => {
      const key = ['customer', 'guest-receipt', sessionId]
      client.setQueryData<GuestReceipt>(key, (current) => current && ({
        ...current,
        orders: current.orders.map((order) =>
          order.orderRef === orderRef ? { ...order, hasFeedback: true } : order,
        ),
      }))
      setSelectedOrder(undefined)
    },
    onError: () => { void receipt.refetch() },
  })
  const bill = receipt.data
  const orders = bill?.orders.map((order) => ({
    ...order,
    dishNames: [...new Set(bill.items.filter((item) => item.orderRef === order.orderRef)
      .map((item) => item.name))],
  })) ?? []
  const orderToReview = orders.find((order) => order.orderRef === selectedOrder && !order.hasFeedback)

  return (
    <main lang="vi" className="mx-auto w-full max-w-3xl space-y-5 px-4 py-8 sm:py-12">
      <Link to="/" className="text-sm font-semibold text-brand">‹ Về trang chủ</Link>
      <h1 className="text-2xl font-bold sm:text-3xl">Hóa đơn đã thanh toán</h1>
      {receipt.isPending && <p role="status">Đang tải hóa đơn…</p>}
      {receipt.isError && (
        <div className="panel space-y-3 p-5">
          <p role="alert">{receiptError(receipt.error)}</p>
          <button type="button" className="btn-secondary" onClick={() => void receipt.refetch()}>Thử lại</button>
        </div>
      )}
      {bill && !receipt.isError && (
        <>
          <section className="panel space-y-4 p-5 sm:p-7">
            <div>
              <p className="break-all font-semibold">{bill.billNumber}</p>
              {tableCode && <p className="text-sm text-muted">Bàn {tableCode}</p>}
              <p className="text-sm text-muted">{new Date(bill.paidAt).toLocaleString('vi-VN')}</p>
            </div>
            <ul className="divide-y divide-stone-100 border-y border-stone-100">
              {groupReceiptItems(bill.items).map((item) => (
                <li key={item.billLineId} className="flex justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium">{item.name}</p>
                    <p className="text-xs text-muted">{item.quantity} × {formatCurrency(item.unitPrice)}</p>
                    {item.options.length > 0 && (
                      <p className="text-xs text-muted">{item.options.map((option) => option.name).join(', ')}</p>
                    )}
                  </div>
                  <span className="shrink-0">{formatCurrency(item.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-2 text-sm text-muted">
              {([
                ['Tạm tính', bill.subTotal],
                ['Giảm giá', -Math.abs(bill.discountAmount)],
                ['VAT', bill.vatAmount],
                ['Phí dịch vụ', bill.serviceAmount],
              ] as const).map(([label, amount]) => (
                <div key={label} className="flex justify-between gap-3">
                  <dt>{label}</dt>
                  <dd className="text-right tabular-nums">{formatCurrency(amount)}</dd>
                </div>
              ))}
            </dl>
            <div className="flex justify-between gap-3 border-t border-stone-100 pt-3 text-sm">
              <span>Phương thức</span>
              <span className="text-right">{(bill.paymentMethods.length ? bill.paymentMethods : [bill.paymentMethod])
                .map((method) => paymentLabels[method.toUpperCase()] ?? method).join(' · ')}</span>
            </div>
            <div className="flex items-center justify-between gap-3 font-semibold">
              <span>Tổng đã trả</span>
              <strong className="text-xl text-brand">{formatCurrency(bill.amountPaid)}</strong>
            </div>
          </section>
          {bill.orders.length > 0 && (
            <section className="panel p-4 sm:p-6">
              <div className="mb-4 flex items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-mint text-brand">
                  <Icon name="star" size={17} />
                </span>
                <h2 className="text-base font-bold sm:text-lg">Đánh giá món đã gọi</h2>
              </div>
              <ul className="space-y-2">
                {orders.map((order) => (
                  <li key={order.orderRef} className="flex items-center justify-between gap-3 rounded-xl bg-stone-50 px-3 py-3 sm:px-4">
                    <div className="min-w-0 break-words">
                      <ul className="space-y-1 text-sm font-medium">
                        {(order.dishNames.length ? order.dishNames : ['Các món đã gọi']).map((name) => (
                          <li key={name}>{name}</li>
                        ))}
                      </ul>
                    </div>
                    {order.hasFeedback ? (
                      <span className="shrink-0 rounded-lg bg-mint px-2.5 py-1 text-xs font-semibold text-brand">Đã đánh giá</span>
                    ) : (
                      <button type="button" className="min-h-10 shrink-0 rounded-lg bg-white px-3 text-sm font-semibold text-brand ring-1 ring-inset ring-stone-200 hover:bg-mint disabled:opacity-50" disabled={feedback.isPending} onClick={() => {
                        feedback.reset()
                        setSelectedOrder(order.orderRef)
                      }}>Đánh giá</button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {selectedOrder && orderToReview && (
            <section>
              <FeedbackForm key={selectedOrder} orderTitle={orderToReview.dishNames.join(', ') || 'Các món đã gọi'} onSubmit={async (values) => {
                try {
                  await feedback.mutateAsync({ orderRef: selectedOrder, rating: values.rating, comment: values.comment ?? '' })
                } catch {
                  // The mutation error is shown next to the form.
                }
              }} />
              {feedback.isError && <p role="alert" className="mt-2 text-sm text-rose-700">{receiptError(feedback.error)}</p>}
            </section>
          )}
        </>
      )}
    </main>
  )
}
