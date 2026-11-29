import { useState } from 'react'
import { useAppSelector } from '../../../app/hooks'
import { Icon } from '../../../components/Icon/Icon'

export function StaffSidebarRestaurant({ collapsed }: { collapsed: boolean }) {
  const user = useAppSelector((state) => state.auth.session?.user)
  const [failedLogo, setFailedLogo] = useState<string>()
  if (!user?.restaurantId) return null
  const logo = user.restaurantLogoUrl?.trim()
  const label = user.restaurantName?.trim() || 'Nhà hàng được phân công'

  return (
    <div
      title={label}
      className={`mb-3 flex shrink-0 items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 ${collapsed ? 'mx-3 justify-center p-1.5' : 'mx-4 px-2.5 py-2'}`}
    >
      <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white/10 text-emerald-100">
        {logo && /^https?:\/\//i.test(logo) && logo !== failedLogo ? (
          <img
            src={logo}
            alt=""
            className="size-full object-cover"
            referrerPolicy="no-referrer"
            onError={() => setFailedLogo(logo)}
          />
        ) : (
          <Icon name="store" size={17} />
        )}
      </span>
      <span
        className={
          collapsed ? 'sr-only' : 'min-w-0 truncate text-sm font-semibold'
        }
      >
        {label}
      </span>
    </div>
  )
}
