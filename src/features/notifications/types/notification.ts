import type { z } from 'zod'
import type { notificationSchema } from '../schemas/notificationSchema'

export type NotificationItem = z.infer<typeof notificationSchema>
export type NotificationFilters = {
  page: number
  type: string
  unreadOnly: boolean
}

export type NotificationRealtimeEvent = {
  notificationId: string
  restaurantId: string
  type: string
  title: string
  message: string
  entityType: string
  entityId: string
  createdAt: string
}

export type TakeawayOrderRealtimeEvent = {
  customerUserId: string
  restaurantId: string
  orderId: string
  action: string
  status?: string | null
  paymentStatus?: string | null
}

export type MenuRealtimeEvent = {
  restaurantId: string
  action: string
  itemId?: string | null
  categoryId?: string | null
  optionId?: string | null
  optionGroupId?: string | null
  availability?: string | null
}

export type PlatformRealtimeEvent = {
  scope: string
  action: string
  userId?: string | null
  restaurantId?: string | null
  transferId?: string | null
}

export type ReservationRealtimeEvent = {
  customerUserId: string
  restaurantId: string
  reservationId: string
  restaurantName?: string | null
  action: string
  status?: string | null
  assignedAreaName?: string | null
  assignedTableCodes?: string[]
}
