import { axiosClient } from '../../../../api/axiosClient'

import type {
  Announcement,
  AnnouncementDraft,
  HistoryDetail,
  HistoryItem,
  NotificationSetting,
  Page,
} from '../types/types'

export function notificationAdminApi(restaurantId: string) {
  const root = `/restaurants/${restaurantId}`
  async function request<T>(
    method: string,
    path: string,
    options?: {
      data?: object
      params?: object
      signal?: AbortSignal
    },
  ) {
    const { data } = await axiosClient.request<{
      isSuccess: boolean
      message?: string
      result: T
    }>({
      method,
      url: root + path,
      ...options,
    })
    if (!data.isSuccess)
      throw new Error(data.message || 'Không thể xử lý thông báo.')
    return data.result
  }

  return {
    announcements: (page: number, signal: AbortSignal) =>
      request<Page<Announcement>>('get', '/announcements', {
        params: { page, pageSize: 20 },
        signal,
      }),
    save: (data: AnnouncementDraft, current?: Announcement) =>
      current
        ? request<Announcement>('put', `/announcements/${current.id}`, {
            data: { ...data, version: current.version },
          })
        : request<Announcement>('post', '/announcements', { data }),
    send: ({ id, version }: Announcement) =>
      request<Announcement>('post', `/announcements/${id}/send`, {
        data: { version },
      }),
    remove: ({ id, version }: Announcement) =>
      request<null>('delete', `/announcements/${id}`, { params: { version } }),
    settings: (signal: AbortSignal) =>
      request<NotificationSetting[]>('get', '/notification-settings', {
        signal,
      }),
    update: (type: string, enabled: boolean) =>
      request<NotificationSetting>(
        'patch',
        `/notification-settings/${encodeURIComponent(type)}`,
        { data: { enabled } },
      ),
    history: (page: number, signal: AbortSignal) =>
      request<Page<HistoryItem>>('get', '/notifications', {
        params: { page, pageSize: 20 },
        signal,
      }),
    detail: (id: string, signal: AbortSignal) =>
      request<HistoryDetail>('get', `/notifications/${id}`, { signal }),
  }
}
