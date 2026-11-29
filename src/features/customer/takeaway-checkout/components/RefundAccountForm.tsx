import { useId, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRefundAccount, saveRefundAccount, takeawayOrderError } from '../api/takeawayOrderApi'

const fields = [
  { name: 'bankName', label: 'Ngân hàng', min: 2, max: 100 },
  { name: 'accountNumber', label: 'Số tài khoản', min: 1, max: 34 },
  { name: 'accountHolder', label: 'Tên chủ tài khoản', min: 2, max: 150 },
] as const

export function RefundAccountForm({ restaurantId, orderId, userId }: {
  restaurantId: string
  orderId: string
  userId: string
}) {
  const id = useId()
  const queryClient = useQueryClient()
  const queryKey = ['customer-refund-account', userId, restaurantId, orderId]
  const account = useQuery({
    queryKey,
    queryFn: ({ signal }) => getRefundAccount(restaurantId, orderId, signal),
    retry: false,
  })
  const save = useMutation({
    mutationFn: (form: FormData) => saveRefundAccount(restaurantId, orderId, {
      bankName: String(form.get('bankName') ?? '').trim(),
      accountNumber: String(form.get('accountNumber') ?? '').trim(),
      accountHolder: String(form.get('accountHolder') ?? '').trim(),
    }),
    onSuccess: (value) => queryClient.setQueryData(queryKey, value),
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!save.isPending) save.mutate(new FormData(event.currentTarget))
  }

  return (
    <section className="space-y-3 rounded-xl border border-stone-200 bg-stone-50 p-4">
      <h3 className="font-semibold">Tài khoản nhận hoàn tiền</h3>
      {account.isPending ? <p role="status">Đang tải thông tin…</p> : account.isError ? (
        <>
          <p role="alert" className="text-sm text-rose-800">{takeawayOrderError(account.error)}</p>
          <button type="button" className="btn-secondary" disabled={account.isFetching} onClick={() => void account.refetch()}>Thử lại</button>
        </>
      ) : account.data.submitted ? (
        <p className="text-sm text-emerald-800">
          Đã gửi thông tin nhận hoàn tiền. Vui lòng chờ nhà hàng chuyển khoản.
        </p>
      ) : (
        <form className="space-y-3" onSubmit={submit}>
          <p className="text-sm text-muted">Kiểm tra kỹ thông tin trước khi gửi. Nếu cần sửa sau khi gửi, vui lòng liên hệ nhà hàng.</p>
          <fieldset disabled={save.isPending} className="space-y-3">
            {fields.map(({ name, label, min, max }) => (
              <label key={name} htmlFor={`${id}-${name}`} className="block text-sm font-medium">
                {label}
                <input id={`${id}-${name}`} name={name} className="field mt-1 w-full"
                  required minLength={min} maxLength={max}
                  inputMode={name === 'accountNumber' ? 'numeric' : undefined}
                  pattern={name === 'accountNumber' ? '[0-9]+' : undefined}
                />
              </label>
            ))}
            <button type="submit" className="btn-primary w-full">{save.isPending ? 'Đang gửi…' : 'Gửi tài khoản nhận tiền'}</button>
          </fieldset>
          {save.isError && <p role="alert" className="text-sm text-rose-800">{takeawayOrderError(save.error)}</p>}
        </form>
      )}
    </section>
  )
}
