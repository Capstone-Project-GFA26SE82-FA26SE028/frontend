import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { notificationAdminApi } from '../api/notificationAdminApi'
import type {
  Announcement,
  AnnouncementDraft,
  NotificationAdminAction,
} from '../types/types'

export const emptyDraft: AnnouncementDraft = {
  title: '',
  message: '',
  allStaff: true,
  recipientRoleIds: [],
}
export const tabs = {
  announcements: 'Thông báo nội bộ',
  history: 'Lịch sử gửi',
  settings: 'Cấu hình',
} as const
export function useNotificationAdmin(restaurantId: string, userId: string) {
  const api = notificationAdminApi(restaurantId)
  const client = useQueryClient()
  const scope = ['admin-notifications', userId, restaurantId]
  const [tab, setTab] = useState<keyof typeof tabs>('announcements')
  const [page, setPage] = useState(1)
  const [edit, setEdit] = useState<{
    draft: AnnouncementDraft
    current?: Announcement
  } | null>(null)
  const [confirm, setConfirm] = useState<Extract<
    NotificationAdminAction,
    { kind: 'send' | 'remove' }
  > | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  const announcements = useQuery({
    queryKey: [...scope, 'announcements', page],
    queryFn: ({ signal }) => api.announcements(page, signal),
    enabled: tab === 'announcements',
    retry: false,
  })
  const history = useQuery({
    queryKey: [...scope, 'history', page],
    queryFn: ({ signal }) => api.history(page, signal),
    enabled: tab === 'history',
    retry: false,
  })
  const settings = useQuery({
    queryKey: [...scope, 'settings'],
    queryFn: ({ signal }) => api.settings(signal),
    enabled: tab === 'settings',
    retry: false,
  })
  const detail = useQuery({
    queryKey: [...scope, 'history-detail', detailId],
    queryFn: ({ signal }) => api.detail(detailId!, signal),
    enabled: !!detailId,
    retry: false,
  })
  const change = useMutation({
    mutationFn: async (action: NotificationAdminAction) => {
      switch (action.kind) {
        case 'save':
          await api.save(action.draft, action.current)
          break
        case 'send':
          await api.send(action.announcement)
          break
        case 'remove':
          await api.remove(action.announcement)
          break
        case 'setting': {
          const saved = await api.update(action.type, action.enabled)
          client.setQueryData<NonNullable<typeof settings.data>>(
            [...scope, 'settings'],
            (current) =>
              current?.map((item) => (item.type === saved.type ? saved : item)),
          )
          break
        }
      }
    },
    onSuccess: async (_, action) => {
      setEdit(null)
      setConfirm(null)
      if (action.kind === 'remove' && announcements.data?.items.length === 1) {
        setPage((previous) => Math.max(1, previous - 1))
      }
      await client.invalidateQueries({ queryKey: scope })
    },
  })

  const query =
    tab === 'announcements'
      ? announcements
      : tab === 'history'
        ? history
        : settings
  const total =
    tab === 'announcements'
      ? announcements.data?.totalCount
      : history.data?.totalCount

  return {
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
  }
}
