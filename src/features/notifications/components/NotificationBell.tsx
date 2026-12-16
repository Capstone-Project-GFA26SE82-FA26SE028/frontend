import { useState } from 'react'
import { Icon } from '../../../components/Icon/Icon'
import { Modal } from '../../../components/Modal/Modal'
import { useAppSelector } from '../../../app/hooks'
import { useNotifications } from '../hooks/useNotifications'
import { useNotificationSound } from '../hooks/useNotificationSound'
import { NotificationsPanel } from '../pages/NotificationsPanel'
import { notificationError, unreadLabel } from '../utils/notification'

export function NotificationBell({ dark = false }: { dark?: boolean }) {
  const user = useAppSelector((s) => s.auth.session?.user)
  return <NotificationDialog dark={dark} role={user?.roleId} key={`${user?.userId}:${user?.restaurantId}`} />
}

function NotificationDialog({ dark, role }: { dark: boolean; role?: string }) {
  const [open, setOpen] = useState(false)
  const model = useNotifications(open)
  useNotificationSound(model.unread.data?.count)
  const count = model.unread.data?.count || 0
  return (
    <>
      <button
        type="button"
        aria-label={`Thông báo, ${count} chưa đọc`}
        aria-haspopup="dialog"
        aria-expanded={open}
        title={
          model.unread.isError
            ? notificationError(model.unread.error)
            : 'Thông báo'
        }
        onClick={() => setOpen(true)}
        className={`relative flex size-10 shrink-0 items-center justify-center rounded-xl ${dark ? 'text-white hover:bg-white/10' : 'text-slate-600 hover:bg-emerald-50'}`}
      >
        <Icon name="bell" size={19} />
        {count > 0 && (
          <span
            aria-hidden="true"
            className="absolute right-0 top-0 min-w-4 rounded-full bg-emerald-700 px-1 text-center text-[10px] font-bold leading-4 text-white"
          >
            {unreadLabel(count)}
          </span>
        )}
        {model.unread.isError && (
          <span
            aria-hidden="true"
            className="absolute right-0 top-0 size-2 rounded-full bg-amber-500"
          />
        )}
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {model.unread.isError
          ? notificationError(model.unread.error)
          : `${count} thông báo chưa đọc`}
      </span>
      {open && (
        <Modal title="Thông báo" className="focus-visible:outline-none" onClose={() => setOpen(false)}>
          {model.unread.isError && (
            <div role="alert" className="px-5 pt-4 text-sm text-rose-700">
              {notificationError(model.unread.error)}
              <button
                type="button"
                className="ml-3 underline"
                onClick={() => void model.unread.refetch()}
              >
                Thử lại
              </button>
            </div>
          )}
          <NotificationsPanel model={model} role={role} onClose={() => setOpen(false)} />
        </Modal>
      )}
    </>
  )
}
