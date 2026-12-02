import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
} from '@microsoft/signalr'
import { toast } from 'react-toastify'
import type { CartRealtimeEvent, CustomerCart } from '../types/types'

function buildHubUrl() {
  const apiUrl = import.meta.env.VITE_API_URL || '/api'
  return apiUrl.replace(/\/+$/, '') + '/hubs/table-session'
}

export function useTableSessionRealtime(sessionId?: string) {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!sessionId) return

    let disposed = false
    let joined = false

    const connection = new HubConnectionBuilder()
      .withUrl(buildHubUrl(), { withCredentials: true })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build()

    const cartKey = ['customer-cart', sessionId]
    const ordersKey = ['customer-orders', sessionId]
    const mutationKey = ['customer-cart-write', sessionId]

    async function joinGroup() {
      if (disposed || connection.state !== HubConnectionState.Connected) return
      try {
        await connection.invoke('JoinTableSession', sessionId)
        joined = true
      } catch {
        joined = false
      }
    }

    connection.on('CartUpdated', (payload: CartRealtimeEvent) => {
      if (disposed || !payload || payload.tableSessionId !== sessionId) return

      const isMutating = queryClient.isMutating({ mutationKey }) > 0

      if (payload.action === 'updated' && payload.cart) {
        const current = queryClient.getQueryData<CustomerCart>(cartKey)
        if (current && current.version === payload.cart.version) return
        if (!isMutating) {
          queryClient.setQueryData(cartKey, payload.cart)
          if (current) {
            toast.info('Giỏ hàng của bàn vừa được cập nhật.', {
              toastId: 'cart-realtime-updated',
            })
          }
        }
        return
      }

      if (payload.action === 'ordered') {
        void queryClient.invalidateQueries({ queryKey: cartKey })
        void queryClient.invalidateQueries({ queryKey: ordersKey })
        if (!isMutating) {
          toast.info('Một thành viên trong bàn vừa gửi đơn gọi món.', {
            toastId: 'cart-realtime-ordered',
          })
        }
        return
      }

      if (payload.action === 'deleted') {
        void queryClient.invalidateQueries({ queryKey: cartKey })
        if (!isMutating) {
          toast.info('Giỏ hàng của bàn vừa được làm mới.', {
            toastId: 'cart-realtime-deleted',
          })
        }
      }
    })

    connection.onreconnected(async () => {
      if (disposed) return
      await joinGroup()
      await queryClient.invalidateQueries({ queryKey: cartKey })
    })

    void connection
      .start()
      .then(async () => {
        if (disposed) {
          await connection.stop().catch(() => {})
          return
        }
        await joinGroup()
      })
      .catch(() => {})

    return () => {
      disposed = true
      if (joined && connection.state === HubConnectionState.Connected) {
        void connection
          .invoke('LeaveTableSession', sessionId)
          .catch(() => {})
          .finally(() => {
            void connection.stop().catch(() => {})
          })
        return
      }
      void connection.stop().catch(() => {})
    }
  }, [queryClient, sessionId])
}
