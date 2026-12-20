import { useEffect } from 'react'
import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr'
import { toast } from 'react-toastify'
import { useAppSelector } from '../../../app/hooks'
import { store } from '../../../app/store'
import { setHubConnected } from '../../../lib/realtimeStatus'
import type {
  MenuRealtimeEvent,
  NotificationRealtimeEvent,
  PlatformRealtimeEvent,
  ReservationRealtimeEvent,
  TakeawayOrderRealtimeEvent,
} from '../types/notification'
import {
  attachNotificationMenuConnection,
  detachNotificationMenuConnection,
  handleMenuUpdatedEvent,
  handleRestaurantsChangedEvent,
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
    const matchesOrder = (prefix: 'takeaway-order' | 'customer-refund-account') => ({
      predicate: (query: { queryKey: readonly unknown[] }) =>
        query.queryKey[0] === prefix &&
        String(query.queryKey[1] ?? '').toLowerCase() === userId.toLowerCase() &&
        String(query.queryKey[2] ?? '').toLowerCase() === normalizedRestaurant &&
        String(query.queryKey[3] ?? '').toLowerCase() === normalizedOrder,
    })

    void queryClient.invalidateQueries(matchesOrder('takeaway-order'))
    void queryClient.invalidateQueries(matchesOrder('customer-refund-account'))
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
    let retryTimer: number | undefined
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

    connection.on('NotificationsUpdated', () => {
      if (disposed) return
      void queryClient.invalidateQueries({ queryKey: key })
    })

    connection.on('UserProfileUpdated', () => {
      if (disposed) return
      void queryClient.invalidateQueries({ queryKey: ['profile', userId] })
    })

    connection.on(
      'TakeawayCartUpdated',
      (payload?: { restaurantId?: string | null }) => {
        if (disposed) return
        const normalizedRestaurant = payload?.restaurantId?.toLowerCase()
        if (normalizedRestaurant) {
          void queryClient.invalidateQueries({
            predicate: (query) =>
              query.queryKey[0] === 'takeaway-cart' &&
              String(query.queryKey[1] ?? '').toLowerCase() === userId.toLowerCase() &&
              String(query.queryKey[2] ?? '').toLowerCase() === normalizedRestaurant,
          })
          return
        }
        void queryClient.invalidateQueries({ queryKey: ['takeaway-cart', userId] })
      },
    )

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
      if (disposed) return
      handleMenuUpdatedEvent(queryClient, payload)
    })

    connection.on(
      'RestaurantsUpdated',
      (payload?: { restaurantId?: string | null; action?: string | null }) => {
        if (disposed) return
        handleRestaurantsChangedEvent(queryClient, payload)
      },
    )

    connection.on('ReservationUpdated', (payload: ReservationRealtimeEvent) => {
      if (
        disposed ||
        !payload ||
        payload.customerUserId?.toLowerCase() !== userId.toLowerCase()
      ) {
        return
      }
      void queryClient.invalidateQueries({ queryKey: ['my-reservations', userId] })

      const place = payload.restaurantName ? ` tại ${payload.restaurantName}` : ''
      const tables =
        payload.assignedTableCodes && payload.assignedTableCodes.length > 0
          ? ` (Bàn ${payload.assignedTableCodes.join(', ')})`
          : ''
      const message =
        payload.action === 'confirmed'
          ? `Nhà hàng đã xác nhận đặt bàn${place}${tables}.`
          : payload.action === 'rejected'
            ? `Yêu cầu đặt bàn${place} đã bị từ chối.`
            : payload.action === 'updated'
              ? `Lịch đặt bàn${place} vừa được nhà hàng cập nhật${tables}.`
              : payload.action === 'cancelled'
                ? `Đặt bàn${place} đã được hủy.`
                : payload.action === 'checked_in'
                  ? `Bạn đã nhận bàn${place}${tables}.`
                  : payload.action === 'expired'
                    ? `Yêu cầu đặt bàn${place} đã hết hạn duyệt.`
                    : payload.action === 'no_show'
                      ? `Đặt bàn${place} đã chuyển sang không đến do quá giờ giữ bàn.`
                      : null
      if (message) {
        toast.info(message, {
          toastId: `reservation-${payload.reservationId}-${payload.action}`,
        })
      }
    })

    if (roleId === 'admin') {
      connection.on('RolesUpdated', () => {
        if (disposed) return
        void queryClient.invalidateQueries({ queryKey: ['roles'] })
        void queryClient.invalidateQueries({ queryKey: ['user-roles'] })
        void queryClient.invalidateQueries({ queryKey: ['users'] })
      })
    }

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
          void queryClient.invalidateQueries({ queryKey: ['staff-account-search'] })
          void queryClient.invalidateQueries({ queryKey: ['sessions'] })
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
          void queryClient.invalidateQueries({ queryKey: ['registration-documents'] })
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
          return
        }
        if (payload.scope === 'roles') {
          void queryClient.invalidateQueries({ queryKey: ['roles'] })
          void queryClient.invalidateQueries({ queryKey: ['user-roles'] })
          void queryClient.invalidateQueries({ queryKey: ['session-roles'] })
          void queryClient.invalidateQueries({ queryKey: ['sessions'] })
          void queryClient.invalidateQueries({ queryKey: ['users'] })
          invalidatePlatformLogs()
        }
      })
    }

    connection.onreconnecting(() => {
      if (!disposed) setHubConnected('notifications', false)
    })

    connection.onreconnected(() => {
      if (disposed) return
      setHubConnected('notifications', true)
      attachNotificationMenuConnection(connection)
      void queryClient.invalidateQueries({ queryKey: key })
      void queryClient.invalidateQueries({ queryKey: ['profile', userId] })
      invalidateTakeawayQueries(queryClient, userId)
      void queryClient.invalidateQueries({ queryKey: ['my-reservations', userId] })
      void queryClient.invalidateQueries({ queryKey: ['takeaway-menu', userId] })
      void queryClient.invalidateQueries({ queryKey: ['takeaway-cart-edit-menu'] })
      void queryClient.invalidateQueries({ queryKey: ['takeaway-cart', userId] })
      void queryClient.invalidateQueries({ queryKey: ['online-restaurants'] })
      void queryClient.invalidateQueries({ queryKey: ['online-restaurant'] })
      void queryClient.invalidateQueries({ queryKey: ['public-reservation-restaurants'] })
      if (roleId === 'admin') {
        void queryClient.invalidateQueries({ queryKey: ['roles'] })
        void queryClient.invalidateQueries({ queryKey: ['user-roles'] })
      }
      if (roleId === 'platform_admin') {
        void queryClient.invalidateQueries({ queryKey: ['sessions'] })
        void queryClient.invalidateQueries({ queryKey: ['session-roles'] })
        void queryClient.invalidateQueries({ queryKey: ['users'] })
        void queryClient.invalidateQueries({ queryKey: ['user-roles'] })
        void queryClient.invalidateQueries({ queryKey: ['staff-account-search'] })
        void queryClient.invalidateQueries({ queryKey: ['roles'] })
        void queryClient.invalidateQueries({ queryKey: ['staff-transfer'] })
        void queryClient.invalidateQueries({ queryKey: ['restaurants'] })
        void queryClient.invalidateQueries({ queryKey: ['restaurant-registrations'] })
        void queryClient.invalidateQueries({ queryKey: ['registration-documents'] })
        void queryClient.invalidateQueries({ queryKey: ['activity-logs'] })
        void queryClient.invalidateQueries({ queryKey: ['audit-logs'] })
      }
    })

    async function start() {
      try {
        await connection.start()
        if (disposed) {
          await connection.stop().catch(() => {})
          return
        }
        setHubConnected('notifications', true)
        attachNotificationMenuConnection(connection)
      } catch {
        setHubConnected('notifications', false)
        if (!disposed) retryTimer = window.setTimeout(() => void start(), 5000)
      }
    }
    connection.onclose(() => {
      setHubConnected('notifications', false)
      if (!disposed) retryTimer = window.setTimeout(() => void start(), 5000)
    })
    void start()

    return () => {
      disposed = true
      setHubConnected('notifications', false)
      window.clearTimeout(retryTimer)
      detachNotificationMenuConnection(connection)
      void connection.stop().catch(() => {})
    }
  }, [hasToken, queryClient, roleId, userId])
}
