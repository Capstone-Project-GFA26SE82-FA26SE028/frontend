import { useId, useState } from 'react'
import { formatCurrency } from '../../../../utils/currency'
import { cashShiftError } from '../../shifts/api/cashShiftApi'
import { useBillLoyalty } from '../hooks/useBillLoyalty'
import { useSaveLoyaltyPhone } from '../hooks/useSaveLoyaltyPhone'
import { loyaltyPhoneSchema } from '../schemas/loyaltyPhoneSchema'
import type { BillVoucherAdjustment } from '../types/types'

export function LoyaltyPhoneForm({
  billId,
  restaurantId,
  shiftId,
  customerRef,
  subTotal,
  adjustments,
}: {
  billId: string
  restaurantId: string
  shiftId: string
  customerRef: string | null
  subTotal: number
  adjustments?: BillVoucherAdjustment[]
}) {
  const id = useId()
  const pointsId = useId()
  const [phone, setPhone] = useState('')
  const [pointsInput, setPointsInput] = useState('')
  const [validation, setValidation] = useState('')
  const [pointsValidation, setPointsValidation] = useState('')
  const assign = useSaveLoyaltyPhone(billId)
  const { customer, mutation: loyaltyMutation } = useBillLoyalty(billId, restaurantId, shiftId, customerRef)

  const tierAdjustment = adjustments?.find((item) => item.type === 'LoyaltyTier')
  const pointsAdjustment = adjustments?.find((item) => item.type === 'LoyaltyPoints')
  const nonPointDiscounts = (adjustments ?? [])
    .filter((item) => item.type !== 'LoyaltyPoints')
    .reduce((sum, item) => sum + item.amount, 0)
  const remainingSubTotal = Math.max(0, subTotal - nonPointDiscounts)
  const rate = customer.data?.moneyPerRedeemedPoint && customer.data.moneyPerRedeemedPoint > 0
    ? customer.data.moneyPerRedeemedPoint
    : 100
  const maxRedeemablePoints = customer.data
    ? Math.min(customer.data.availablePoints, Math.floor(remainingSubTotal / rate))
    : 0
  const parsedPoints = Number.parseInt(pointsInput.trim(), 10)
  const previewDiscount = Number.isInteger(parsedPoints) && parsedPoints > 0 ? parsedPoints * rate : 0
  const busy = assign.isPending || loyaltyMutation.isPending

  function submitPoints() {
    if (busy) return
    const trimmed = pointsInput.trim()
    const value = Number.parseInt(trimmed, 10)
    if (!trimmed || !/^\d+$/.test(trimmed) || value <= 0) {
      setPointsValidation('Vui lòng nhập số điểm nguyên dương.')
      return
    }
    if (customer.data && value > customer.data.availablePoints) {
      setPointsValidation(`Khách hàng chỉ có ${customer.data.availablePoints} điểm khả dụng.`)
      return
    }
    if (value * rate > remainingSubTotal) {
      setPointsValidation(`Số tiền giảm (${formatCurrency(value * rate)}) vượt quá phần còn lại (${formatCurrency(remainingSubTotal)}).`)
      return
    }
    setPointsValidation('')
    loyaltyMutation.mutate({ type: 'redeem', points: value }, {
      onSuccess: () => setPointsInput(''),
    })
  }

  return (
    <details className="group/loyalty border-b border-slate-100">
      <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 px-4 py-2 text-xs hover:bg-slate-50 focus-visible:outline-emerald-600 [&::-webkit-details-marker]:hidden">
        <span className="shrink-0 font-semibold text-slate-700">Thành viên</span>
        <span className="ml-auto min-w-0 truncate text-right text-slate-600">
          {customer.data
            ? `${customer.data.loyaltyTierName} · ${customer.data.availablePoints.toLocaleString('vi-VN')} điểm`
            : customerRef
              ? 'Đã gắn thành viên'
              : 'Thêm số điện thoại'}
        </span>
        <span
          aria-hidden="true"
          className="size-1.5 shrink-0 rotate-45 border-r border-b border-slate-500 transition-transform group-open/loyalty:rotate-[225deg]"
        />
      </summary>
      <div className="space-y-2 px-4 pb-2.5">
        <form
          className="space-y-1.5"
          onSubmit={(event) => {
            event.preventDefault()
            if (busy) return
            const result = loyaltyPhoneSchema.safeParse(phone)
            if (!result.success) {
              setValidation(result.error.issues[0].message)
              return
            }
            setValidation('')
            assign.mutate(result.data)
          }}
        >
          <label htmlFor={id} className="sr-only">Số điện thoại tích điểm</label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              id={id}
              type="tel"
              autoComplete="off"
              maxLength={24}
              value={phone}
              disabled={busy}
              aria-invalid={!!validation}
              aria-describedby={validation ? `${id}-error` : undefined}
              onChange={(event) => {
                setPhone(event.target.value)
                setValidation('')
                if (assign.isError) assign.reset()
              }}
              placeholder="Nhập số điện thoại"
              className="min-h-9 min-w-0 flex-1 basis-36 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
            <button type="submit" className="btn-secondary min-h-9 rounded-lg px-3 py-1.5 disabled:opacity-50" disabled={!phone.trim() || busy}>
              {assign.isPending ? 'Đang lưu…' : customerRef ? 'Đổi SĐT' : 'Lưu'}
            </button>
          </div>
          {(validation || assign.isError) && (
            <p id={`${id}-error`} role="alert" className="text-xs text-rose-700">
              {validation || cashShiftError(assign.error)}
            </p>
          )}
          {assign.isSuccess && (
            <p role="status" className="text-xs text-emerald-800">
              Điểm mới sẽ được cộng sau khi thanh toán.
            </p>
          )}
        </form>

        {customerRef && customer.isPending && (
          <p role="status" className="text-xs text-slate-500">Đang tải thông tin thành viên…</p>
        )}
        {customerRef && customer.isError && (
          <p role="alert" className="text-xs text-rose-700">{cashShiftError(customer.error)}</p>
        )}
        {customerRef && customer.data && (
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-slate-800">
                  {customer.data.customerName} ({customer.data.normalizedPhone})
                </p>
                <p className="text-slate-500">
                  Hạng <span className="font-medium text-slate-700">{customer.data.loyaltyTierName}</span>
                  {customer.data.discountPercent > 0 ? ` (−${customer.data.discountPercent}%)` : ''}
                  {' · '}Khả dụng <span className="font-medium text-emerald-800">{customer.data.availablePoints} điểm</span>
                  {` (${formatCurrency(rate)}/điểm)`}
                </p>
              </div>
            </div>

            {tierAdjustment ? (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-emerald-50 px-2.5 py-1.5">
                <span className="text-emerald-900">
                  {tierAdjustment.reason || 'Ưu đãi hạng thành viên'} · −{formatCurrency(tierAdjustment.amount)}
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => loyaltyMutation.mutate({ type: 'removeTier' })}
                  className="shrink-0 font-semibold text-rose-700 hover:underline disabled:opacity-50"
                >
                  Gỡ ưu đãi hạng
                </button>
              </div>
            ) : customer.data.discountPercent > 0 && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">
                  Hạng {customer.data.loyaltyTierName} được giảm {customer.data.discountPercent}%.
                </span>
                <button
                  type="button"
                  disabled={busy || remainingSubTotal <= 0}
                  onClick={() => loyaltyMutation.mutate({ type: 'applyTier' })}
                  className="btn-secondary min-h-8 rounded-lg px-2.5 py-1 text-xs disabled:opacity-50"
                >
                  Áp ưu đãi hạng
                </button>
              </div>
            )}

            {pointsAdjustment && (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-emerald-50 px-2.5 py-1.5">
                <span className="text-emerald-900">
                  {pointsAdjustment.reason || 'Đã đổi điểm tích lũy'} · −{formatCurrency(pointsAdjustment.amount)}
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => loyaltyMutation.mutate({ type: 'removeRedeem' })}
                  className="shrink-0 font-semibold text-rose-700 hover:underline disabled:opacity-50"
                >
                  Hủy đổi điểm
                </button>
              </div>
            )}

            {customer.data.availablePoints > 0 && remainingSubTotal > 0 && (
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor={pointsId} className="sr-only">Số điểm muốn đổi</label>
                  <input
                    id={pointsId}
                    type="number"
                    min={1}
                    max={Math.max(1, maxRedeemablePoints)}
                    inputMode="numeric"
                    value={pointsInput}
                    disabled={busy}
                    onChange={(event) => {
                      setPointsInput(event.target.value)
                      setPointsValidation('')
                      if (loyaltyMutation.isError) loyaltyMutation.reset()
                    }}
                    placeholder={`Đổi điểm (tối đa ${maxRedeemablePoints})`}
                    className="min-h-8 min-w-0 flex-1 basis-32 rounded-lg border border-slate-200 bg-white px-2.5 text-xs focus:border-emerald-500 focus:outline-none"
                  />
                  {maxRedeemablePoints > 0 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setPointsInput(String(maxRedeemablePoints))
                        setPointsValidation('')
                      }}
                      className="min-h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      Tối đa
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!pointsInput.trim() || busy}
                    onClick={submitPoints}
                    className="btn-secondary min-h-8 rounded-lg px-2.5 py-1 text-xs disabled:opacity-50"
                  >
                    {pointsAdjustment ? 'Đổi lại điểm' : 'Đổi điểm'}
                  </button>
                </div>
                {previewDiscount > 0 && (
                  <p className="text-slate-500">
                    Quy đổi: <span className="font-medium text-slate-700">−{formatCurrency(previewDiscount)}</span>
                  </p>
                )}
              </div>
            )}

            {(pointsValidation || loyaltyMutation.isError) && (
              <p role="alert" className="text-xs text-rose-700">
                {pointsValidation || cashShiftError(loyaltyMutation.error)}
              </p>
            )}
          </div>
        )}
      </div>
    </details>
  )
}
