import { NotificationBell } from '../../features/notifications/components/NotificationBell'
import { Link, NavLink, Outlet, useMatch } from 'react-router-dom'
import { BrandLogo } from '../../components/BrandLogo/BrandLogo'
import { useAppSelector } from '../../app/hooks'
import { LogoutButton } from '../../features/auth/components/LogoutButton'
import { CashierToolbar } from './CashierToolbar'

export function CashierLayout() {
  const isProfile = useMatch('/cashier/profile')
  const user = useAppSelector((state) => state.auth.session?.user)
  return (
    <div
      lang="vi"
      className="flex min-h-dvh flex-col bg-[#f3f6f4] text-slate-800 lg:h-dvh lg:overflow-hidden"
    >
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-4 bg-[#123d30] px-5 py-3 text-white sm:px-8">
        <div className="flex items-center gap-5">
          <BrandLogo />
          <span className="border-l border-white/20 pl-5 text-sm font-medium">
            Quầy thu ngân
          </span>
        </div>
        <div className="flex items-center gap-2">
          <NotificationBell dark />
          <details className="relative">
            <summary className="cursor-pointer rounded-xl bg-white/10 px-4 py-2 text-sm">
              {user?.fullName || user?.userName}
            </summary>
            <div className="absolute right-0 z-20 mt-2 w-48 rounded-xl border bg-white p-2 shadow-lg">
              <Link
                to="/cashier/profile"
                onClick={(event) => event.currentTarget.closest('details')?.removeAttribute('open')}
                className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50"
              >
                Hồ sơ cá nhân
              </Link>
              <LogoutButton compact />
            </div>
          </details>
        </div>
      </header>
      <nav
        aria-label="Điều hướng thu ngân"
        className="flex shrink-0 flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-5 py-2"
      >
        <NavLink
          end
          to="/cashier"
          className="rounded-lg px-3 py-2 text-sm font-semibold aria-[current=page]:bg-emerald-50 aria-[current=page]:text-emerald-800"
        >
          Ca làm việc
        </NavLink>
        <NavLink
          to="/cashier/table-billing"
          className="rounded-lg px-3 py-2 text-sm font-semibold aria-[current=page]:bg-emerald-50 aria-[current=page]:text-emerald-800"
        >
          Bàn & hóa đơn
        </NavLink>
        <NavLink
          to="/cashier/takeaway-orders"
          className="rounded-lg px-3 py-2 text-sm font-semibold aria-[current=page]:bg-emerald-50 aria-[current=page]:text-emerald-800"
        >
          Đơn online
        </NavLink>
        <NavLink
          to="/cashier/reservations"
          className="rounded-lg px-3 py-2 text-sm font-semibold aria-[current=page]:bg-emerald-50 aria-[current=page]:text-emerald-800"
        >
          Đặt bàn
        </NavLink>
        <NavLink
          to="/cashier/cash-movements"
          className="rounded-lg px-3 py-2 text-sm font-semibold aria-[current=page]:bg-emerald-50 aria-[current=page]:text-emerald-800"
        >
          Thu/chi trong ca
        </NavLink>
        <NavLink
          to="/cashier/shift-reports"
          className="rounded-lg px-3 py-2 text-sm font-semibold aria-[current=page]:bg-emerald-50 aria-[current=page]:text-emerald-800"
        >
          Báo cáo ca
        </NavLink>
        <NavLink
          to="/cashier/loyalty"
          className="rounded-lg px-3 py-2 text-sm font-semibold aria-[current=page]:bg-emerald-50 aria-[current=page]:text-emerald-800"
        >
          Thành viên &amp; điểm
        </NavLink>
        <CashierToolbar />
      </nav>
      <main className="flex min-h-0 flex-1 items-center-safe justify-center p-3 sm:p-4 lg:overflow-y-auto lg:overscroll-contain">
        {isProfile ? (
          <div className="w-full max-w-4xl self-start py-3">
            <Outlet />
          </div>
        ) : (
          <Outlet />
        )}
      </main>
    </div>
  )
}
