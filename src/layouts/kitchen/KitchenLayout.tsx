import { useCallback, useEffect, useState } from 'react'
import { Link, Outlet, useMatch } from 'react-router-dom'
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
  const isProfile = useMatch('/kitchen/profile')
  const { state, pending, loading, errors, dismissFeedback, stations } =
    useKds()
  const [focus, setFocus] = useState(false)
  const toggleFocus = useCallback(() => {
    setFocus((prev) => {
      const next = !prev
      if (next) {
        void document.documentElement.requestFullscreen?.().catch(() => {})
      } else if (document.fullscreenElement) {
        void document.exitFullscreen?.().catch(() => {})
      }
      return next
    })
  }, [])
  useEffect(() => {
    const syncFullscreen = () => {
      if (!document.fullscreenElement) {
        setFocus(false)
      }
    }
    document.addEventListener('fullscreenchange', syncFullscreen)
    return () => document.removeEventListener('fullscreenchange', syncFullscreen)
  }, [])
  useEffect(() => {
    const old = document.title
    document.title = 'DineLink · Kitchen display'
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
    <div lang="vi" className="h-dvh flex flex-col overflow-hidden bg-[#f2f8fa] text-[#253754]">
      <a
        href="#kitchen-main"
        className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-white focus:p-4"
      >
        Đến nội dung màn hình bếp
      </a>
      <KdsWorkspaceHeader focus={focus} onToggleFocus={toggleFocus} />
      {isProfile ? (
        <main id="kitchen-main" className="min-h-0 flex-1 overflow-y-auto px-3 py-6 sm:px-4">
          <div className="mx-auto w-full max-w-4xl">
            <Link
              to="/kitchen"
              className="mb-3 inline-flex min-h-10 items-center gap-2 rounded-lg text-sm font-semibold text-emerald-800 hover:underline"
            >
              <Icon name="arrow" size={16} className="rotate-180" />
              Về màn hình bếp
            </Link>
            <Outlet />
          </div>
        </main>
      ) : (
        <main
          id="kitchen-main"
          className={`mx-auto flex w-full flex-1 min-h-0 flex-col overflow-hidden px-2.5 py-1.5 sm:px-4 sm:py-2 ${
            focus ? '' : 'max-w-[1920px]'
          }`}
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
          {!loading && !errors.length && !stations.length && (
            <p role="status" className="mb-2 text-xs">
              Chưa có trạm bếp đang hoạt động.
            </p>
          )}
          <fieldset
            className="flex flex-1 min-h-0 flex-col overflow-hidden min-w-0"
            disabled={pending}
            aria-busy={pending}
          >
            <Outlet />
          </fieldset>
        </main>
      )}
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
