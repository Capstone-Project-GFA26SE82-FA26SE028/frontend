import { DashboardWelcome } from '../components/DashboardWelcome'
import { useDashboard } from '../hooks/useDashboard'
import { DashboardStats } from '../components/DashboardStats'
import { StatusChart } from '../components/StatusChart'
import { DashboardSettings } from '../components/DashboardSettings'
import { DashboardSection } from '../components/DashboardSection'
export function DashboardPage() {
  const data = useDashboard()
  return (
    <div className="space-y-4">
      <h1 className="sr-only">Tổng quan</h1>
      <DashboardWelcome restaurantName={data.userCounts.data?.restaurantName} />
      <DashboardStats
        users={data.userCounts.data?.all ?? null}
        active={data.userCounts.data?.active ?? null}
      />
      <div className="grid gap-4 xl:grid-cols-2">
        {data.userCounts.data ? (
          <StatusChart
            title="Tài khoản người dùng"
            icon="users"
            label="Tổng tài khoản"
            items={data.userStatus}
          />
        ) : (
          <DashboardSection title="Tài khoản người dùng" icon="users">
            {data.userCounts.isError ? (
              <>
                <p role="alert" className="text-sm text-rose-700">
                  Không tải được số liệu tài khoản.
                </p>
                <button
                  type="button"
                  className="mt-2 text-sm font-medium text-emerald-700 underline"
                  onClick={() => void data.userCounts.refetch()}
                >
                  Thử lại
                </button>
              </>
            ) : (
              <p role="status" className="text-sm text-slate-500">
                Đang tải số liệu tài khoản…
              </p>
            )}
          </DashboardSection>
        )}
        <DashboardSettings fees={data.currentFees} payOs={data.payOs} />
      </div>
    </div>
  )
}
