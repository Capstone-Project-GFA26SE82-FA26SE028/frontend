import { Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import { Icon } from '../../components/Icon/Icon'
import { useCashShift } from '../../features/cashier/shifts/hooks/useCashShift'

export function CashierToolbar() {
  const { user, workspace } = useCashShift()
  const shift = workspace.data?.shift
  const openedAt = shift?.status === 'Active' &&
    shift.cashierUserRef.toLowerCase() === user.userId.toLowerCase()
    ? shift.openedAt
    : undefined

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      toast.info('Trình duyệt chưa cho phép mở toàn màn hình.')
    }
  }

  return (
    <div className="ml-auto flex shrink-0 items-center gap-2">
      <button
        type="button"
        aria-label="Bật hoặc tắt toàn màn hình"
        title="Toàn màn hình"
        className="grid size-9 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-emerald-50 hover:text-emerald-700"
        onClick={() => void toggleFullscreen()}
      >
        <Icon name="monitor" size={16} />
      </button>
      {openedAt && (
        <Link
          to="/cashier"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:text-emerald-700"
        >
          <span className="size-2 rounded-full bg-emerald-500" />
          Ca mở {new Date(openedAt).toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </Link>
      )}
    </div>
  )
}
