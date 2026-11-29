import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { Modal } from '../../../../components/Modal/Modal'
import { formatCurrency, formatCurrencyInput } from '../../../../utils/currency'
import {
  cashShiftError,
  closeCashShift,
  getShiftReconciliation,
} from '../api/cashShiftApi'
import { openingCashSchema } from '../schemas/cashShiftSchema'

export function CloseShiftModal({
  shiftId,
  onClose,
}: {
  shiftId: string
  onClose: () => void
}) {
  const [actual, setActual] = useState('')
  const [handover, setHandover] = useState('')
  const [reason, setReason] = useState('')
  const client = useQueryClient()
  const reconciliation = useQuery({
    queryKey: ['cashier', 'shift-reconciliation', shiftId],
    queryFn: ({ signal }) => getShiftReconciliation(shiftId, signal),
    staleTime: 0,
    retry: false,
  })
  const close = useMutation({
    mutationFn: (values: Parameters<typeof closeCashShift>[1]) =>
      closeCashShift(shiftId, values),
    retry: false,
    onSuccess: async () => {
      await Promise.all(
        [
          'current-shift',
          'cash-movement-shift',
          'shift-reports',
          'shift-reconciliation',
        ].map((key) =>
          client.invalidateQueries({ queryKey: ['cashier', key] }),
        ),
      )
      toast.success('Đã đóng ca làm việc.')
      onClose()
    },
    onError: () => {
      void reconciliation.refetch()
      void client.invalidateQueries({ queryKey: ['cashier', 'current-shift'] })
      void client.invalidateQueries({ queryKey: ['cashier', 'shift-reports'] })
    },
  })
  const preview = reconciliation.data
  const actualCash = openingCashSchema.safeParse(actual)
  const cashHandleOver = openingCashSchema.safeParse(handover)
  const difference =
    preview && actualCash.success
      ? actualCash.data - preview.expectedCash
      : undefined
  const excessHandover =
    actualCash.success &&
    cashHandleOver.success &&
    cashHandleOver.data > actualCash.data
  const reasonRequired = difference !== undefined && difference !== 0

  return (
    <Modal
      title="Đóng ca làm việc"
      closeLabel="Đóng"
      onClose={() => {
        if (!close.isPending) onClose()
      }}
    >
      <form
        className="space-y-4 p-5 sm:p-6"
        onSubmit={(event) => {
          event.preventDefault()
          if (
            close.isPending ||
            reconciliation.isFetching ||
            reconciliation.isError ||
            !preview?.canClose ||
            !actualCash.success ||
            !cashHandleOver.success ||
            excessHandover ||
            (reasonRequired && !reason.trim())
          )
            return
          close.mutate({
            actualCash: actualCash.data,
            cashHandleOver: cashHandleOver.data,
            differenceReason: reason.trim() || undefined,
          })
        }}
      >
        {reconciliation.isPending && <p role="status">Đang tải đối soát…</p>}
        {reconciliation.isError && (
          <div className="space-y-2">
            <p role="alert" className="text-sm text-rose-700">
              {cashShiftError(reconciliation.error)}
            </p>
            <button
              type="button"
              className="btn-secondary"
              disabled={reconciliation.isFetching}
              onClick={() => void reconciliation.refetch()}
            >
              Thử lại
            </button>
          </div>
        )}
        {preview && (
          <>
            <div className="flex flex-wrap justify-between gap-2 rounded-xl bg-emerald-50 p-4 text-emerald-900">
              <span>Tiền mặt dự kiến</span>
              <strong>{formatCurrency(preview.expectedCash)}</strong>
            </div>
            {!preview.canClose && (
              <div
                role="alert"
                className="space-y-1 rounded-xl bg-amber-50 p-4 text-sm text-amber-900"
              >
                <p className="font-semibold">Cần xử lý trước khi đóng ca</p>
                {[...new Set(preview.blockers.map((item) => item.message))].map(
                  (message) => (
                    <p key={message}>{message}</p>
                  ),
                )}
                <button
                  type="button"
                  className="underline"
                  disabled={reconciliation.isFetching}
                  onClick={() => void reconciliation.refetch()}
                >
                  Kiểm tra lại
                </button>
              </div>
            )}
            {preview.canClose && (
              <fieldset
                disabled={close.isPending}
                className="grid gap-3 sm:grid-cols-2"
              >
                {(
                  [
                    ['Tiền mặt kiểm đếm', actual, setActual],
                    ['Tiền mặt bàn giao', handover, setHandover],
                  ] as const
                ).map(([label, value, setValue]) => (
                  <label key={label} className="text-sm font-semibold">
                    {label}
                    <input
                      required
                      inputMode="numeric"
                      className="field mt-1 w-full"
                      placeholder="0 đ"
                      value={formatCurrencyInput(value)}
                      onChange={(event) => {
                        const digits = event.target.value.replace(/\./g, '')
                        if (/^\d*$/.test(digits)) setValue(digits)
                      }}
                    />
                  </label>
                ))}
                {excessHandover && (
                  <p
                    role="alert"
                    className="text-sm text-rose-700 sm:col-span-2"
                  >
                    Tiền bàn giao không được vượt quá tiền kiểm đếm.
                  </p>
                )}
                {difference !== undefined && (
                  <p className="text-sm sm:col-span-2">
                    Chênh lệch <strong>{formatCurrency(difference)}</strong>
                  </p>
                )}
                {reasonRequired && (
                  <label className="text-sm font-semibold sm:col-span-2">
                    Lý do chênh lệch
                    <input
                      required
                      maxLength={1000}
                      className="field mt-1 w-full"
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                    />
                  </label>
                )}
              </fieldset>
            )}
          </>
        )}
        {close.isError && (
          <p role="alert" className="text-sm text-rose-700">
            {cashShiftError(close.error)}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            className="btn-secondary"
            disabled={close.isPending}
            onClick={onClose}
          >
            Quay lại
          </button>
          <button
            type="submit"
            className="btn-primary"
            disabled={
              close.isPending ||
              reconciliation.isFetching ||
              reconciliation.isError ||
              !preview?.canClose ||
              !actualCash.success ||
              !cashHandleOver.success ||
              excessHandover ||
              (reasonRequired && !reason.trim())
            }
          >
            {close.isPending ? 'Đang đóng ca…' : 'Xác nhận đóng ca'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
