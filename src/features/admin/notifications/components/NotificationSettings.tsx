import { notificationRoles as roles } from '../constants'
import type { NotificationSetting } from '../types/types'

export function NotificationSettings({
  settings,
  pending,
  onToggle,
}: {
  settings: NotificationSetting[]
  pending: boolean
  onToggle: (type: string, enabled: boolean) => void
}) {
  return (
    <div className="space-y-3">
      {settings.map((item) => (
        <label
          key={item.type}
          className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3"
        >
          <span>
            <span className="block font-medium">{item.title}</span>
            <span className="text-sm text-slate-600">
              {[
                ...item.recipientRoles.map((role) => roles[role] ?? role),
                ...(item.customer ? ['Khách hàng'] : []),
              ].join(', ')}
              {item.required && (
                <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs">
                  Bắt buộc
                </span>
              )}
            </span>
          </span>
          <span className="relative shrink-0">
            <input
              type="checkbox"
              role="switch"
              aria-label={item.title}
              className="peer sr-only"
              checked={item.enabled}
              disabled={item.required || pending}
              onChange={(event) => onToggle(item.type, event.target.checked)}
            />
            <span
              aria-hidden="true"
              className={`relative block h-6 w-11 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-600 peer-focus-visible:ring-offset-2 peer-disabled:opacity-60 ${item.enabled ? 'bg-emerald-700' : 'bg-slate-300'}`}
            >
              <span
                className={`absolute top-1 size-4 rounded-full bg-white shadow-sm ${item.enabled ? 'right-1' : 'left-1'}`}
              />
            </span>
          </span>
        </label>
      ))}
    </div>
  )
}
