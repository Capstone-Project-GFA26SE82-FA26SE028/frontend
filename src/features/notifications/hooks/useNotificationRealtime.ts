import { useEffect } from 'react'
import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr'
import { toast } from 'react-toastify'
import { useAppSelector } from '../../../app/hooks'
import { store } from '../../../app/store'
import type {
  MenuRealtimeEvent,
  NotificationRealtimeEvent,
  PlatformRealtimeEvent,
  TakeawayOrderRealtimeEvent,
} from '../types/notification'
import {
  attachNotificationMenuConnection,
  detachNotificationMenuConnection,
} from '../utils/menuRealtimeSubscription'

function buildNotificationHubUrl() {
  const apiUrl = import.meta.env.VITE_API_URL || '/api'
  return apiUrl.replace(/\/+$/, '') + '/hubs/notifications'
}

function invalidateTakeawayQueries(
  queryClient: QueryClient,
  userId: string,
  restaurantId?: string,
  orderId?: string,
) {
  void queryClient.invalidateQueries({ queryKey: ['takeaway-orders', userId] })

  const normalizedRestaurant = restaurantId?.toLowerCase()
  const normalizedOrder = orderId?.toLowerCase()
  if (normalizedRestaurant && normalizedOrder) {
    void queryClient.invalidateQueries({
      queryKey: ['takeaway-order', userId, normalizedRestaurant, normalizedOrder],
    })
    void queryClient.invalidateQueries({
      queryKey: ['customer-refund-account', userId, normalizedRestaurant, normalizedOrder],
    })
  } else {
    void queryClient.invalidateQueries({ queryKey: ['takeaway-order', userId] })
    void queryClient.invalidateQueries({ queryKey: ['customer-refund-account', userId] })
  }
}

export function useNotificationRealtime() {
  const queryClient = useQueryClient()
  const userId = useAppSelector((s) => s.auth.session?.user?.userId)
  const roleId = useAppSelector((s) => s.auth.session?.user?.roleId)
  const hasToken = useAppSelector((s) => !!s.auth.session?.accessToken)

  useEffect(() => {
    if (!userId || !hasToken) return

    let disposed = false
    const key = ['notifications', userId]

    const connection = new HubConnectionBuilder()
      .withUrl(buildNotificationHubUrl(), {
        accessTokenFactory: () =>
          store.getState().auth.session?.accessToken ?? '',
        withCredentials: true,
      })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build()

    connection.on('NotificationReceived', (payload: NotificationRealtimeEvent) => {
      if (disposed || !payload) return
      void queryClient.invalidateQueries({ queryKey: key })
      if (
        payload.entityType === 'Order' &&
        (payload.type?.startsWith('Takeaway') || payload.type?.startsWith('Refund'))
      ) {
        invalidateTakeawayQueries(queryClient, userId, payload.restaurantId, payload.entityId)
      }
      toast.info(payload.title || 'Bạn có thông báo mới.', {
        toastId: `notif-${payload.notificationId}`,
      })
    })

    connection.on('TakeawayOrderUpdated', (payload: TakeawayOrderRealtimeEvent) => {
      if (
        disposed ||
        !payload ||
        payload.customerUserId?.toLowerCase() !== userId.toLowerCase()
      ) {
        return
      }
      invalidateTakeawayQueries(queryClient, userId, payload.restaurantId, payload.orderId)
    })

    connection.on('MenuUpdated', (payload: MenuRealtimeEvent) => {
      if (disposed || !payload?.restaurantId) return
      const normalized = payload.restaurantId.toLowerCase()
      void queryClient.invalidateQueries({
        predicate: (query) =>
          (query.queryKey[0] === 'takeaway-menu' &&
            String(query.queryKey[2] ?? '').toLowerCase() === normalized) ||
          (query.queryKey[0] === 'takeaway-cart-edit-menu' &&
            String(query.queryKey[1] ?? '').toLowerCase() === normalized) ||
          (query.queryKey[0] === 'takeaway-cart' &&
            String(query.queryKey[2] ?? '').toLowerCase() === normalized),
      })

      if (
        payload.action === 'item_availability' ||
        payload.action === 'option_availability'
      ) {
        toast.info('Thực đơn vừa cập nhật tình trạng phục vụ món.', {
          toastId: 'takeaway-menu-availability',
        })
      }
    })

    if (roleId === 'platform_admin') {
      const invalidatePlatformLogs = () => {
        void queryClient.invalidateQueries({ queryKey: ['activity-logs'] })
        void queryClient.invalidateQueries({ queryKey: ['audit-logs'] })
      }

      connection.on('PlatformUpdated', (payload: PlatformRealtimeEvent) => {
        if (disposed || !payload) return
        if (payload.scope === 'sessions') {
          void queryClient.invalidateQueries({ queryKey: ['sessions'] })
          invalidatePlatformLogs()
          return
        }
        if (payload.scope === 'users') {
          void queryClient.invalidateQueries({ queryKey: ['users'] })
          void queryClient.invalidateQueries({ queryKey: ['restaurants', 'staff'] })
          invalidatePlatformLogs()
          return
        }
        if (payload.scope === 'staff-transfer') {
          void queryClient.invalidateQueries({ queryKey: ['staff-transfer'] })
          void queryClient.invalidateQueries({ queryKey: ['users'] })
          void queryClient.invalidateQueries({ queryKey: ['restaurants', 'staff'] })
          invalidatePlatformLogs()
          return
        }
        if (payload.scope === 'registrations') {
          void queryClient.invalidateQueries({ queryKey: ['restaurant-registrations'] })
          void queryClient.invalidateQueries({ queryKey: ['restaurants'] })
          void queryClient.invalidateQueries({ queryKey: ['users'] })
          invalidatePlatformLogs()
          if (payload.action === 'registration_submitted') {
            toast.info('Có hồ sơ đăng ký nhà hàng mới đang chờ duyệt.', {
              toastId: 'platform-new-registration',
            })
          }
          return
        }
        if (payload.scope === 'restaurants') {
          void queryClient.invalidateQueries({ queryKey: ['restaurants'] })
          invalidatePlatformLogs()
        }
      })
    }

    connection.onreconnected(() => {
      if (disposed) return
      attachNotificationMenuConnection(connection)
      void queryClient.invalidateQueries({ queryKey: key })
      invalidateTakeawayQueries(queryClient, userId)
      void queryClient.invalidateQueries({ queryKey: ['takeaway-menu', userId] })
      void queryClient.invalidateQueries({ queryKey: ['takeaway-cart-edit-menu'] })
      void queryClient.invalidateQueries({ queryKey: ['takeaway-cart', userId] })
      if (roleId === 'platform_admin') {
        void queryClient.invalidateQueries({ queryKey: ['sessions'] })
        void queryClient.invalidateQueries({ queryKey: ['users'] })
        void queryClient.invalidateQueries({ queryKey: ['staff-transfer'] })
        void queryClient.invalidateQueries({ queryKey: ['restaurants'] })
        void queryClient.invalidateQueries({ queryKey: ['restaurant-registrations'] })
        void queryClient.invalidateQueries({ queryKey: ['activity-logs'] })
        void queryClient.invalidateQueries({ queryKey: ['audit-logs'] })
      }
    })

    void connection
      .start()
      .then(() => {
        if (disposed) {
          void connection.stop().catch(() => {})
          return
        }
        attachNotificationMenuConnection(connection)
      })
      .catch(() => {})

    return () => {
      disposed = true
      detachNotificationMenuConnection(connection)
      void connection.stop().catch(() => {})
    }
  }, [hasToken, queryClient, roleId, userId])
}
