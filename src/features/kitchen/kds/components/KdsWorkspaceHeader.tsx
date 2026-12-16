import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppSelector } from '../../../../app/hooks'
import { Icon } from '../../../../components/Icon/Icon'
import { BrandLogo } from '../../../../components/BrandLogo/BrandLogo'
import { LogoutButton } from '../../../auth/components/LogoutButton'
import { useKds } from '../hooks/useKds'
import { useClock } from '../hooks/useClock'
import { isTicketLate } from '../utils/format'
import { KdsOperations } from './KdsOperations'
import { NotificationBell } from '../../../notifications/components/NotificationBell'

export function KdsWorkspaceHeader({
  focus = false,
  onToggleFocus,
}: {
  focus?: boolean
  onToggleFocus?: () => void
} = {}) {
  const { stations, stationId, setStationId, pending, tickets } = useKds()
  const now = useClock()
  const lateCount = tickets.filter(
    (t) =>
      ['Pending', 'Cooking', 'Ready', 'Hold'].includes(t.status) &&
      isTicketLate(t, now),
  ).length
  const user = useAppSelector((state) => state.auth.session?.user)
  const displayName = user?.fullName || user?.userName || 'Bếp'
  const [accountOpen, setAccountOpen] = useState(false)
  const accountRef = useRef<HTMLDivElement>(null)
  const accountButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!accountRef.current?.contains(event.target as Node)) {
        setAccountOpen(false)
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && accountOpen) {
        setAccountOpen(false)
        accountButtonRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [accountOpen])

  return (
    <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 bg-[#123d30] px-3 py-2.5 text-white shadow-sm sm:gap-3 sm:px-5">
      <div className="flex min-w-0 items-center gap-3">
        {!focus && (
          <Link
            to="/kitchen"
            aria-label="DineLink - Bếp"
            className="flex shrink-0 items-center"
          >
            <BrandLogo />
          </Link>
        )}
        <div
          className={`flex flex-wrap items-center gap-2 ${
            !focus ? 'border-l border-white/20 pl-3' : ''
          }`}
        >
          <h1 className="whitespace-nowrap text-base font-extrabold tracking-tight text-white sm:text-lg">
            Màn hình bếp
          </h1>
          {stations.length === 1 && (
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-400/35 bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-100">
              <span className="size-2 rounded-full bg-emerald-400" />
              {stations[0].kitchenStationName}
            </span>
          )}
          {!stations.length && (
            <span className="inline-flex items-center whitespace-nowrap rounded-full border border-amber-300/40 bg-amber-500/20 px-2.5 py-0.5 text-xs font-bold text-amber-100">
              Chưa phân công trạm bếp
            </span>
          )}
          {stations.length > 1 && (
            <select
              aria-label="Trạm bếp"
              title="Chọn trạm bếp được phân công"
              value={stationId}
              disabled={pending}
              onChange={(event) => setStationId(event.target.value)}
              className="min-h-10 min-w-0 max-w-52 rounded-xl border border-white/20 bg-white/10 px-3 text-sm font-bold text-white outline-none focus:border-emerald-300 focus:ring-2 focus:ring-emerald-400/30"
            >
              {stations.map((station) => (
                <option
                  key={station.kitchenStationId}
                  value={station.kitchenStationId}
                  className="text-slate-900"
                >
                  {station.kitchenStationName}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-wrap items-center justify-between gap-2 xl:justify-end">
        <KdsOperations
          now={now}
          focus={focus}
          onToggleFocus={onToggleFocus}
          lateCount={lateCount}
          dark
        />

        <div className="ml-auto flex shrink-0 items-center gap-1.5 xl:ml-1 xl:border-l xl:border-white/20 xl:pl-2">
          <NotificationBell dark />
          {!focus && (
            <div
              ref={accountRef}
              className="relative"
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget))
                  setAccountOpen(false)
              }}
            >
              <button
                ref={accountButtonRef}
                type="button"
                aria-label="Mở menu tài khoản"
                aria-expanded={accountOpen}
                aria-controls="kitchen-account-dropdown"
                onClick={() => setAccountOpen((open) => !open)}
                className="flex min-h-10 items-center gap-2 rounded-xl px-2 text-white transition-colors hover:bg-white/10"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/15 font-semibold text-white">
                  {displayName.slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden max-w-36 truncate text-sm font-semibold text-white 2xl:block">
                  {displayName}
                </span>
                <Icon
                  name="chevron"
                  size={14}
                  className={`text-white/70 transition-transform ${accountOpen ? '-rotate-90' : 'rotate-90'}`}
                />
              </button>
              {accountOpen && (
                <div
                  id="kitchen-account-dropdown"
                  className="absolute right-0 top-[calc(100%+8px)] w-64 overflow-hidden rounded-2xl border border-slate-100 bg-white text-slate-800 shadow-[0_12px_40px_#18352a14]"
                >
                  <div className="border-b border-slate-100 px-5 py-4">
                    <p className="break-words text-base font-semibold text-[#344760]">
                      {displayName}
                    </p>
                    <p className="mt-1 break-words text-sm text-slate-500">
                      {user?.email}
                    </p>
                  </div>
                  <div className="p-2">
                    <Link
                      to="/kitchen/profile"
                      onClick={() => setAccountOpen(false)}
                      className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50"
                    >
                      Hồ sơ cá nhân
                    </Link>
                    <LogoutButton />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
