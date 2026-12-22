export type RealtimeHubName = 'notifications' | 'staff' | 'tableSession'

const hubState: Record<RealtimeHubName, boolean> = {
  notifications: false,
  staff: false,
  tableSession: false,
}

const listeners = new Set<() => void>()

export function setHubConnected(hub: RealtimeHubName, connected: boolean) {
  if (hubState[hub] === connected) return
  hubState[hub] = connected
  for (const listener of listeners) {
    listener()
  }
}

export function isHubConnected(hub: RealtimeHubName) {
  return hubState[hub]
}

export function subscribeRealtimeStatus(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * Returns `false` when the SignalR hub is connected (pure realtime, no redundant polling),
 * and falls back to `fallbackMs` whenever the hub is disconnected.
 */
export function realtimePollInterval(hub: RealtimeHubName, fallbackMs: number): number | false {
  return hubState[hub] ? false : fallbackMs
}
