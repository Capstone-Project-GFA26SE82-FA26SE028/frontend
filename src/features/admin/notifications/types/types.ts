export type AnnouncementDraft = {
  title: string
  message: string
  allStaff: boolean
  recipientRoleIds: string[]
}

export type Announcement = AnnouncementDraft & {
  id: string
  version: string
  status: string
  sentAt: string | null
  notificationId: string | null
}

export type NotificationSetting = {
  type: string
  title: string
  required: boolean
  enabled: boolean
  recipientRoles: string[]
  customer: boolean
}

export type Page<T> = { items: T[]; totalCount: number }
export type HistoryItem = {
  id: string
  title: string
  message: string
  createdAt: string
}
export type HistoryDetail = {
  notification: HistoryItem
  recipients: { userId: string; fullName: string; readAt: string | null }[]
}

export type NotificationAdminAction =
  | { kind: 'save'; draft: AnnouncementDraft; current?: Announcement }
  | { kind: 'send' | 'remove'; announcement: Announcement }
  | { kind: 'setting'; type: string; enabled: boolean }
