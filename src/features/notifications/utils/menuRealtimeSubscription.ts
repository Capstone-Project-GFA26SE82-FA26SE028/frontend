import { useEffect } from 'react'
import { HubConnectionState, type HubConnection } from '@microsoft/signalr'

const subscriptions = new Map<string, number>()
let activeConnection: HubConnection | null = null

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

  useEffect(() => {
    if (!normalized) return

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
  }, [normalized])
}
