import { NotificationDetailModal } from '../components/NotificationDetailModal'
import { AnnouncementForm } from '../components/AnnouncementForm'
import { NotificationSettings } from '../components/NotificationSettings'
import { AnnouncementList } from '../components/AnnouncementList'
import { NotificationHistoryList } from '../components/NotificationHistoryList'
import { isAxiosError } from 'axios'
import { useAppSelector } from '../../../../app/hooks'
import { Modal } from '../../../../components/Modal/Modal'
import { Icon } from '../../../../components/Icon/Icon'
import { PageHeading } from '../../../../components/PageHeading/PageHeading'
import {
  emptyDraft,
  tabs,
  useNotificationAdmin,
} from '../hooks/useNotificationAdmin'

function errorMessage(error: unknown) {
  if (isAxiosError(error) && typeof error.response?.data?.message === 'string')
    return error.response.data.message
  return error instanceof Error ? error.message : 'Không thể xử lý thông báo.'
}

export function NotificationAdminPage() {
  const user = useAppSelector((state) => state.auth.session?.user)
  if (!user?.restaurantId) return <p>Tài khoản chưa được gán nhà hàng.</p>
  return (
    <Workspace
      key={user.userId + ':' + user.restaurantId}
      restaurantId={user.restaurantId}
      userId={user.userId}
    />
  )
}

function Workspace({
  restaurantId,
  userId,
}: {
  restaurantId: string
  userId: string
}) {
  const {
    tab,
    setTab,
    page,
    setPage,
    edit,
    setEdit,
    confirm,
    setConfirm,
    detailId,
    setDetailId,
    announcements,
    history,
    settings,
    detail,
    change,
    query,
    total,
  } = useNotificationAdmin(restaurantId, userId)

  return (
    <>
      <PageHeading
        title="Quản lý thông báo"
        description="Gửi thông báo cho nhân viên và xem lịch sử nhận."
        action={
          tab === 'announcements' && (
            <button
              type="button"
              className="btn-primary inline-flex items-center gap-2"
              onClick={() => {
                change.reset()
                setEdit({ draft: emptyDraft })
              }}
            >
              <Icon name="plus" size={18} /> Tạo thông báo
            </button>
          )
        }
      />
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div
          role="group"
          aria-label="Mục quản lý thông báo"
          className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl bg-slate-100 p-1"
        >
          {Object.entries(tabs).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              className={`min-h-10 rounded-lg px-3 text-sm font-semibold transition-colors sm:px-4 ${tab === key ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600 hover:bg-white/70'}`}
              disabled={change.isPending}
              onClick={() => {
                setTab(key as keyof typeof tabs)
                setPage(1)
                change.reset()
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {query.isPending && <p role="status">Đang tải…</p>}
        {query.isError && (
          <div role="alert" className="space-y-2 text-rose-700">
            <p>{errorMessage(query.error)}</p>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void query.refetch()}
            >
              Thử lại
            </button>
          </div>
        )}
        {change.isError && !edit && !confirm && (
          <p role="alert" className="text-rose-700">
            {errorMessage(change.error)}
          </p>
        )}
        {tab === 'announcements' && announcements.data && (
          <AnnouncementList
            items={announcements.data.items}
            onEdit={(item) => {
              change.reset()
              setEdit({ draft: item, current: item })
            }}
            onConfirm={(kind, announcement) => {
              change.reset()
              setConfirm({ kind, announcement })
            }}
            onViewRecipients={setDetailId}
          />
        )}
        {tab === 'history' && history.data && (
          <NotificationHistoryList
            items={history.data.items}
            onViewRecipients={setDetailId}
          />
        )}
        {tab === 'settings' && settings.data && (
          <NotificationSettings
            settings={settings.data}
            pending={change.isPending}
            onToggle={(type, enabled) =>
              change.mutate({ kind: 'setting', type, enabled })
            }
          />
        )}
        {tab !== 'settings' && (page > 1 || (total ?? 0) > 20) && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="btn-secondary"
              disabled={page === 1 || query.isFetching}
              onClick={() => setPage(page - 1)}
            >
              Trang trước
            </button>
            <span>Trang {page}</span>
            <button
              type="button"
              className="btn-secondary"
              disabled={page * 20 >= (total ?? 0) || query.isFetching}
              onClick={() => setPage(page + 1)}
            >
              Trang sau
            </button>
          </div>
        )}
      </section>
      {edit && (
        <AnnouncementForm
          edit={edit}
          pending={change.isPending}
          error={change.isError ? errorMessage(change.error) : undefined}
          onChange={setEdit}
          onClose={() => setEdit(null)}
          onSave={(draft) =>
            change.mutate({ kind: 'save', draft, current: edit.current })
          }
        />
      )}
      {confirm && (
        <Modal
          title={
            confirm.kind === 'send' ? 'Xác nhận gửi thông báo' : 'Xóa bản nháp'
          }
          onClose={() => {
            if (!change.isPending) setConfirm(null)
          }}
        >
          <div className="space-y-4 p-5">
            <p>{confirm.announcement.title}</p>
            {change.isError && (
              <p role="alert" className="text-rose-700">
                {errorMessage(change.error)}
              </p>
            )}
            <button
              type="button"
              className="btn-primary"
              disabled={change.isPending}
              onClick={() => change.mutate(confirm)}
            >
              {confirm.kind === 'send' ? 'Gửi thông báo' : 'Xóa bản nháp'}
            </button>
          </div>
        </Modal>
      )}
      {detailId && (
        <NotificationDetailModal
          detail={detail.data}
          pending={detail.isPending}
          error={detail.isError ? errorMessage(detail.error) : undefined}
          onClose={() => setDetailId(null)}
        />
      )}
    </>
  )
}
