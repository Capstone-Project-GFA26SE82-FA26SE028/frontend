import { useEffect } from 'react'
import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import {
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
  type HubConnection,
} from '@microsoft/signalr'
import { toast } from 'react-toastify'
import { useAppSelector } from '../../../app/hooks'
import type { MenuRealtimeEvent } from '../types/notification'

const subscriptions = new Map<string, number>()
let activeConnection: HubConnection | null = null

function buildPublicMenuHubUrl() {
  const apiUrl = import.meta.env.VITE_API_URL || '/api'
  return apiUrl.replace(/\/+$/, '') + '/hubs/public-menu'
}

export function handleMenuUpdatedEvent(
  queryClient: QueryClient,
  payload?: MenuRealtimeEvent | null,
) {
  if (!payload?.restaurantId) return
  const normalized = payload.restaurantId.toLowerCase()
  void queryClient.invalidateQueries({
    predicate: (query) =>
      (query.queryKey[0] === 'takeaway-menu' &&
        String(query.queryKey[2] ?? '').toLowerCase() === normalized) ||
      (query.queryKey[0] === 'takeaway-cart-edit-menu' &&
        String(query.queryKey[1] ?? '').toLowerCase() === normalized) ||
      (query.queryKey[0] === 'takeaway-cart' &&
        String(query.queryKey[2] ?? '').toLowerCase() === normalized) ||
      (query.queryKey[0] === 'menu-recommendations' &&
        String(query.queryKey[2] ?? '').toLowerCase() === normalized),
  })

  if (
    payload.action === 'item_availability' ||
    payload.action === 'option_availability'
  ) {
    toast.info('Thực đơn vừa cập nhật tình trạng phục vụ món.', {
      toastId: 'takeaway-menu-availability',
    })
  } else if (
    payload.action === 'restaurant_updated' ||
    payload.action === 'restaurant_logo_updated'
  ) {
    void queryClient.invalidateQueries({ queryKey: ['online-restaurants'] })
    void queryClient.invalidateQueries({ queryKey: ['public-reservation-restaurants'] })
    void queryClient.invalidateQueries({
      predicate: (query) =>
        query.queryKey[0] === 'online-restaurant' &&
        String(query.queryKey[1] ?? '').toLowerCase() === normalized,
    })
  }
}

export function handleRestaurantsChangedEvent(
  queryClient: QueryClient,
  payload?: { restaurantId?: string | null; action?: string | null } | null,
) {
  void queryClient.invalidateQueries({ queryKey: ['online-restaurants'] })
  void queryClient.invalidateQueries({ queryKey: ['public-reservation-restaurants'] })
  const normalized = payload?.restaurantId?.toLowerCase()
  if (normalized) {
    void queryClient.invalidateQueries({
      predicate: (query) =>
        query.queryKey[0] === 'online-restaurant' &&
        String(query.queryKey[1] ?? '').toLowerCase() === normalized,
    })
  } else {
    void queryClient.invalidateQueries({ queryKey: ['online-restaurant'] })
  }
}

function invokeMenuGroup(
  connection: HubConnection,
  method: 'JoinRestaurantMenu' | 'LeaveRestaurantMenu',
  restaurantId: string,
) {
  if (connection.state !== HubConnectionState.Connected) return
  void connection.invoke(method, restaurantId).catch(() => {})
}

export function attachNotificationMenuConnection(connection: HubConnection) {
  activeConnection = connection
  for (const [restaurantId, count] of subscriptions) {
    if (count > 0) {
      invokeMenuGroup(connection, 'JoinRestaurantMenu', restaurantId)
    }
  }
}

export function detachNotificationMenuConnection(connection: HubConnection) {
  if (activeConnection === connection) {
    activeConnection = null
  }
}

export function useRestaurantMenuRealtime(restaurantId?: string) {
  const normalized = restaurantId?.toLowerCase() ?? ''
  const queryClient = useQueryClient()
  const hasAuthenticatedSession = useAppSelector(
    (state) =>
      !!state.auth.session?.user?.userId && !!state.auth.session?.accessToken,
  )

  useEffect(() => {
    if (!normalized) return

    if (hasAuthenticatedSession) {
      const prev = subscriptions.get(normalized) ?? 0
      subscriptions.set(normalized, prev + 1)
      if (prev === 0 && activeConnection) {
        invokeMenuGroup(activeConnection, 'JoinRestaurantMenu', normalized)
      }

      return () => {
        const current = subscriptions.get(normalized) ?? 0
        if (current <= 1) {
          subscriptions.delete(normalized)
          if (activeConnection) {
            invokeMenuGroup(activeConnection, 'LeaveRestaurantMenu', normalized)
          }
        } else {
          subscriptions.set(normalized, current - 1)
        }
      }
    }

    let disposed = false
    let retryTimer: number | undefined
    const connection = new HubConnectionBuilder()
      .withUrl(buildPublicMenuHubUrl())
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build()

    connection.on('MenuUpdated', (payload: MenuRealtimeEvent) => {
      if (disposed) return
      handleMenuUpdatedEvent(queryClient, payload)
    })

    connection.onreconnected(() => {
      if (disposed) return
      invokeMenuGroup(connection, 'JoinRestaurantMenu', normalized)
      void queryClient.invalidateQueries({
        queryKey: ['takeaway-menu', 'guest', normalized],
      })
    })

    async function start() {
      try {
        await connection.start()
        if (disposed) {
          await connection.stop().catch(() => {})
          return
        }
        invokeMenuGroup(connection, 'JoinRestaurantMenu', normalized)
      } catch {
        if (!disposed) retryTimer = window.setTimeout(() => void start(), 5000)
      }
    }
    connection.onclose(() => {
      if (!disposed) retryTimer = window.setTimeout(() => void start(), 5000)
    })
    void start()

    return () => {
      disposed = true
      window.clearTimeout(retryTimer)
      invokeMenuGroup(connection, 'LeaveRestaurantMenu', normalized)
      void connection.stop().catch(() => {})
    }
  }, [hasAuthenticatedSession, normalized, queryClient])
}

export function useOnlineRestaurantsRealtime() {
  const queryClient = useQueryClient()
  const hasAuthenticatedSession = useAppSelector(
    (state) =>
      !!state.auth.session?.user?.userId && !!state.auth.session?.accessToken,
  )

  useEffect(() => {
    if (hasAuthenticatedSession) return

    let disposed = false
    let retryTimer: number | undefined
    const connection = new HubConnectionBuilder()
      .withUrl(buildPublicMenuHubUrl())
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build()

    connection.on(
      'RestaurantsUpdated',
      (payload?: { restaurantId?: string | null; action?: string | null }) => {
        if (disposed) return
        handleRestaurantsChangedEvent(queryClient, payload)
      },
    )

    connection.onreconnected(() => {
      if (disposed) return
      void queryClient.invalidateQueries({ queryKey: ['online-restaurants'] })
    })

    async function start() {
      try {
        await connection.start()
        if (disposed) {
          await connection.stop().catch(() => {})
        }
      } catch {
        if (!disposed) retryTimer = window.setTimeout(() => void start(), 5000)
      }
    }
    connection.onclose(() => {
      if (!disposed) retryTimer = window.setTimeout(() => void start(), 5000)
    })
    void start()

    return () => {
      disposed = true
      window.clearTimeout(retryTimer)
      void connection.stop().catch(() => {})
    }
  }, [hasAuthenticatedSession, queryClient])
}
