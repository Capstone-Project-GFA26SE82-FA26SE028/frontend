import { useId, useState } from 'react'

export function TakeawayPickupForm({
  disabled,
  pending,
  error,
  onCollect,
}: {
  disabled: boolean
  pending: boolean
  error?: string
  onCollect: (pickupCode: string) => void
}) {
  const id = useId()
  const [code, setCode] = useState('')

  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault()
        if (!disabled && !pending && code.trim()) onCollect(code.trim())
      }}
    >
      <label htmlFor={id} className="text-sm font-semibold text-slate-700">
        Mã nhận món
      </label>
      <input
        id={id}
        className="field"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={64}
        placeholder="Nhập mã khách cung cấp"
        value={code}
        disabled={pending}
        onChange={(event) => setCode(event.target.value)}
      />
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
      <button type="submit" className="btn-primary w-full" disabled={disabled || pending || !code.trim()}>
        {pending ? 'Đang xác nhận…' : 'Xác nhận đã giao'}
      </button>
    </form>
  )
}
