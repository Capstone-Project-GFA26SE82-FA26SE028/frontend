import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
} from '@microsoft/signalr'
import { toast } from 'react-toastify'
import { setHubConnected } from '../../../../lib/realtimeStatus'
import type {
  CartRealtimeEvent,
  CustomerCart,
  MenuRealtimeEvent,
  TableSessionBillingRealtimeEvent,
  TableSessionOrdersRealtimeEvent,
  TableSessionServiceRequestRealtimeEvent,
} from '../types/types'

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
    let retryTimer: number | undefined

    const connection = new HubConnectionBuilder()
      .withUrl(buildHubUrl(), { withCredentials: true })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build()

    const cartKey = ['customer-cart', sessionId]
    const menuKey = ['customer-menu', sessionId]
    const menuDetailKey = ['customer-menu-detail', sessionId]
    const ordersKey = ['customer-orders', sessionId]
    const cancellationRequestsKey = ['customer-cancellation-requests', sessionId]
    const checkoutOrderPrefix = ['customer-checkout-order', sessionId]
    const staffCallKey = ['customer', 'staff-call', sessionId]
    const paymentRequestKey = ['customer-payment-request', sessionId]
    const guestReceiptKey = ['customer', 'guest-receipt', sessionId]
    const guestAccessKey = ['customer-guest-access', sessionId]
    const mutationKey = ['customer-cart-write', sessionId]

    async function joinGroup() {
      if (disposed || connection.state !== HubConnectionState.Connected) return
      try {
        await connection.invoke('JoinTableSession', sessionId)
        joined = true
        setHubConnected('tableSession', true)
      } catch {
        joined = false
        setHubConnected('tableSession', false)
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

    connection.on('OrdersUpdated', (payload: TableSessionOrdersRealtimeEvent) => {
      if (disposed || !payload || payload.tableSessionId !== sessionId) return
      void queryClient.invalidateQueries({ queryKey: ordersKey })
      void queryClient.invalidateQueries({ queryKey: cancellationRequestsKey })
      void queryClient.invalidateQueries({ queryKey: checkoutOrderPrefix })
      void queryClient.invalidateQueries({ queryKey: guestReceiptKey })

      if (payload.action === 'confirmed') {
        toast.info('Đơn gọi món của bàn đã được xác nhận.', {
          toastId: 'order-realtime-confirmed',
        })
      } else if (payload.action === 'served') {
        toast.info('Món ăn của bàn đã được phục vụ.', {
          toastId: 'order-realtime-served',
        })
      } else if (payload.action === 'cancellation_approved') {
        toast.info('Yêu cầu hủy món đã được duyệt.', {
          toastId: 'order-realtime-cancel-approved',
        })
      } else if (payload.action === 'cancellation_rejected') {
        toast.info('Yêu cầu hủy món đã bị từ chối.', {
          toastId: 'order-realtime-cancel-rejected',
        })
      } else if (payload.action === 'returned_by_staff') {
        toast.info('Nhân viên đã cập nhật món trả lại cho bàn.', {
          toastId: 'order-realtime-returned-by-staff',
        })
      }
    })

    connection.on(
      'StaffCallUpdated',
      (payload: TableSessionServiceRequestRealtimeEvent) => {
        if (disposed || !payload || payload.tableSessionId !== sessionId) return
        void queryClient.invalidateQueries({ queryKey: staffCallKey })

        if (payload.action === 'acknowledged') {
          toast.info('Nhân viên đã tiếp nhận yêu cầu gọi phục vụ.', {
            toastId: 'staff-call-realtime-ack',
          })
        } else if (payload.action === 'completed') {
          toast.info('Yêu cầu gọi phục vụ đã hoàn tất.', {
            toastId: 'staff-call-realtime-done',
          })
        }
      },
    )

    connection.on(
      'PaymentRequestUpdated',
      (payload: TableSessionServiceRequestRealtimeEvent) => {
        if (disposed || !payload || payload.tableSessionId !== sessionId) return
        void queryClient.invalidateQueries({ queryKey: paymentRequestKey })
        void queryClient.invalidateQueries({ queryKey: guestReceiptKey })

        if (payload.action === 'acknowledged') {
          toast.info('Nhân viên đã tiếp nhận yêu cầu tính tiền.', {
            toastId: 'payment-request-realtime-ack',
          })
        }
      },
    )

    connection.on(
      'BillingUpdated',
      (payload: TableSessionBillingRealtimeEvent) => {
        if (disposed || !payload || payload.tableSessionId !== sessionId) return
        void queryClient.invalidateQueries({ queryKey: guestReceiptKey })
        void queryClient.invalidateQueries({ queryKey: paymentRequestKey })
        void queryClient.invalidateQueries({ queryKey: guestAccessKey })
      },
    )

    connection.on('MenuUpdated', (payload: MenuRealtimeEvent) => {
      if (disposed || !payload) return
      void queryClient.invalidateQueries({ queryKey: menuKey })
      void queryClient.invalidateQueries({ queryKey: menuDetailKey })
      void queryClient.invalidateQueries({ queryKey: cartKey })
      void queryClient.invalidateQueries({ queryKey: ['menu-recommendations'] })

      if (
        payload.action === 'item_availability' ||
        payload.action === 'option_availability'
      ) {
        toast.info('Thực đơn vừa cập nhật tình trạng phục vụ món.', {
          toastId: 'customer-menu-availability',
        })
      }
    })

    connection.onreconnecting(() => {
      if (!disposed) setHubConnected('tableSession', false)
    })

    connection.onreconnected(async () => {
      if (disposed) return
      await joinGroup()
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: cartKey }),
        queryClient.invalidateQueries({ queryKey: menuKey }),
        queryClient.invalidateQueries({ queryKey: menuDetailKey }),
        queryClient.invalidateQueries({ queryKey: ['menu-recommendations'] }),
        queryClient.invalidateQueries({ queryKey: ordersKey }),
        queryClient.invalidateQueries({ queryKey: cancellationRequestsKey }),
        queryClient.invalidateQueries({ queryKey: checkoutOrderPrefix }),
        queryClient.invalidateQueries({ queryKey: staffCallKey }),
        queryClient.invalidateQueries({ queryKey: paymentRequestKey }),
        queryClient.invalidateQueries({ queryKey: guestReceiptKey }),
        queryClient.invalidateQueries({ queryKey: guestAccessKey }),
      ])
    })

    async function start() {
      try {
        await connection.start()
        if (disposed) {
          await connection.stop().catch(() => {})
          return
        }
        await joinGroup()
      } catch {
        setHubConnected('tableSession', false)
        if (!disposed) retryTimer = window.setTimeout(() => void start(), 5000)
      }
    }
    connection.onclose(() => {
      joined = false
      setHubConnected('tableSession', false)
      if (!disposed) retryTimer = window.setTimeout(() => void start(), 5000)
    })
    void start()

    return () => {
      disposed = true
      setHubConnected('tableSession', false)
      window.clearTimeout(retryTimer)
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
