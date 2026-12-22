import axios from 'axios'
import { useState } from 'react'
import { Modal } from '../../../../components/Modal/Modal'

const PAID_CANCEL_REASONS = [
  'Lỡ thanh toán nhầm',
  'Đặt nhầm món / số lượng',
  'Đổi ý, không muốn đặt nữa',
]

export function CancelTakeawayOrderModal({
  isPaid,
  isPending,
  error,
  onClose,
  onConfirm,
}: {
  isPaid: boolean
  isPending: boolean
  error: unknown
  onClose: () => void
  onConfirm: (reason?: string) => void
}) {
  const [reason, setReason] = useState(isPaid ? PAID_CANCEL_REASONS[0] : '')
  const trimmedReason = reason.trim()
  const errorMessage = axios.isAxiosError(error)
    ? error.response?.data?.message
    : error instanceof Error
      ? error.message
      : ''

  return (
    <Modal
      title={isPaid ? 'Hủy đơn & yêu cầu hoàn tiền?' : 'Hủy đơn mang đi?'}
      onClose={() => {
        if (!isPending) onClose()
      }}
    >
      <div className="space-y-4 p-5">
        {isPaid ? (
          <>
            <p className="rounded-xl bg-amber-50 p-3 text-sm leading-5 text-amber-900">
              Bạn chỉ có thể tự hủy trước khi nhà hàng xác nhận nhận đơn. Sau khi hủy, đơn sẽ chuyển sang trạng thái{' '}
              <strong>Chờ hoàn tiền</strong> để bạn nhập tài khoản ngân hàng nhận tiền hoàn.
            </p>
            <div className="space-y-2 text-sm">
              <label htmlFor="takeaway-cancel-reason" className="block font-semibold text-ink">
                Lý do hủy đơn
              </label>
              <div className="flex flex-wrap gap-1.5">
                {PAID_CANCEL_REASONS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={isPending}
                    onClick={() => setReason(preset)}
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                      reason === preset
                        ? 'border-brand bg-mint text-brand'
                        : 'border-stone-200 text-muted hover:bg-stone-50'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <textarea
                id="takeaway-cancel-reason"
                rows={2}
                maxLength={1000}
                disabled={isPending}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Nhập lý do hủy đơn..."
                className="field w-full"
              />
            </div>
          </>
        ) : (
          <p className="text-sm text-muted">Bạn có muốn hủy đơn đang chờ thanh toán này?</p>
        )}
        {Boolean(error) && (
          <p role="alert" className="text-sm text-rose-700">
            {typeof errorMessage === 'string' && errorMessage
              ? errorMessage
              : 'Chưa xác nhận được kết quả hủy. Vui lòng kiểm tra lại trạng thái đơn.'}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="btn-secondary" disabled={isPending} onClick={onClose}>
            Giữ đơn
          </button>
          <button
            type="button"
            className="rounded-xl bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
            disabled={isPending || (isPaid && !trimmedReason)}
            onClick={() => onConfirm(isPaid ? trimmedReason : undefined)}
          >
            {isPending ? 'Đang hủy…' : isPaid ? 'Xác nhận hủy & hoàn tiền' : 'Xác nhận hủy'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
