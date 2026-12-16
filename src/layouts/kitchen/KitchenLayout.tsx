import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { Icon } from '../../components/Icon/Icon'
import { useAppSelector } from '../../app/hooks'
import { useKds } from '../../features/kitchen/kds/hooks/useKds'
import { KdsProvider } from '../../features/kitchen/kds/components/KdsProvider'
import { KdsWorkspaceHeader } from '../../features/kitchen/kds/components/KdsWorkspaceHeader'

export function KitchenLayout() {
  const userId = useAppSelector((s) => s.auth.session?.user.userId)
  return (
    <KdsProvider key={userId}>
      <KitchenWorkspace />
    </KdsProvider>
  )
}

function KitchenWorkspace() {
  const { state, pending, loading, errors, dismissFeedback } =
    useKds()
  useEffect(() => {
    const old = document.title
    document.title = 'DineLink · Màn hình bếp'
    return () => {
      document.title = old
    }
  }, [])
  useEffect(() => {
    if (!state.feedback) return
    const timer = setTimeout(dismissFeedback, 6500)
    return () => clearTimeout(timer)
  }, [state.feedback, dismissFeedback])
  return (
    <div lang="vi" className="flex h-dvh flex-col overflow-hidden bg-slate-100 text-slate-900">
      <a
        href="#kitchen-main"
        className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-white focus:p-4"
      >
        Đến nội dung màn hình bếp
      </a>
      <KdsWorkspaceHeader />
      <main
        id="kitchen-main"
        className="mx-auto flex w-full max-w-[1920px] flex-1 min-h-0 flex-col overflow-hidden px-2 py-1.5 sm:px-4 sm:py-2"
      >
        {(loading || pending) && (
          <p role="status" className="mb-1 text-xs text-emerald-800">
            {pending ? 'Đang lưu…' : 'Đang tải dữ liệu bếp…'}
          </p>
        )}
        {errors.length > 0 && (
          <div
            role="alert"
            className="mb-2 rounded-xl bg-rose-50 p-2 text-xs text-rose-800"
          >
            {errors.map((error) => (
              <p key={error}>{error}</p>
            ))}
          </div>
        )}
        <fieldset
          className="flex flex-1 min-h-0 flex-col overflow-hidden min-w-0"
          disabled={pending}
          aria-busy={pending}
        >
          <Outlet />
        </fieldset>
      </main>
      {state.feedback && (
        <div
          role={state.feedback.error ? 'alert' : 'status'}
          className={`fixed bottom-4 right-4 z-50 flex max-w-[calc(100vw-2rem)] items-start gap-3 rounded-xl p-4 text-sm text-white shadow-xl sm:max-w-sm ${state.feedback.error ? 'bg-rose-800' : 'bg-slate-900'}`}
        >
          <span>{state.feedback.text}</span>
          <button aria-label="Đóng thông báo" onClick={dismissFeedback}>
            <Icon name="close" size={16} />
          </button>
        </div>
      )}
    </div>
  )
}
