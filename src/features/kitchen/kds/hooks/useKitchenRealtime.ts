import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr'
import { toast } from 'react-toastify'
import { useAppSelector } from '../../../../app/hooks'
import { store } from '../../../../app/store'
import { setHubConnected } from '../../../../lib/realtimeStatus'
import { createTableBillingRealtime } from '../../../cashier/table-billing/realtime/tableBillingRealtime'

type KitchenRealtimeEvent = {
  restaurantId: string
  orderId?: string | null
  kitchenTaskId?: string | null
  kitchenStationIds?: string[] | null
  action: string
}

type RestaurantStaffRealtimeEvent = {
  restaurantId: string
  scope: string
  action: string
  tableSessionId?: string | null
  tableSessionIds?: string[] | null
  jointBillId?: string | null
  tableId?: string | null
  orderId?: string | null
  reservationId?: string | null
  billId?: string | null
  paymentId?: string | null
}

function buildStaffHubUrl() {
  const apiUrl = import.meta.env.VITE_API_URL || '/api'
  return apiUrl.replace(/\/+$/, '') + '/hubs/restaurant-staff'
}

export function useKitchenRealtime() {
  const queryClient = useQueryClient()
  const user = useAppSelector((s) => s.auth.session?.user)
  const hasToken = useAppSelector((s) => !!s.auth.session?.accessToken)
  const roleId = user?.roleId
  const userId = user?.userId
  const restaurantId = user?.restaurantId
  const active =
    hasToken &&
    !!restaurantId &&
    (roleId === 'kitchen' ||
      roleId === 'manager' ||
      roleId === 'cashier' ||
      roleId === 'admin')

  useEffect(() => {
    if (!active || !restaurantId || !roleId) return

    let disposed = false
    let retryTimer: number | undefined
    const tableBilling = roleId === 'cashier' ? createTableBillingRealtime(queryClient, restaurantId) : null
    const kitchenPrefix =
      roleId === 'kitchen'
        ? ['kitchen-live']
        : roleId === 'manager'
          ? ['manager-kitchen']
          : null

    const connection = new HubConnectionBuilder()
      .withUrl(buildStaffHubUrl(), {
        accessTokenFactory: () =>
          store.getState().auth.session?.accessToken ?? '',
        withCredentials: true,
      })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build()

    const invalidateManagerTables = () => {
      void queryClient.invalidateQueries({ queryKey: ['tables'] })
      void queryClient.invalidateQueries({ queryKey: ['areas'] })
      void queryClient.invalidateQueries({ queryKey: ['table-qr'] })
      void queryClient.invalidateQueries({ queryKey: ['manager-tables'] })
      void queryClient.invalidateQueries({ queryKey: ['manager-table-areas'] })
      void queryClient.invalidateQueries({ queryKey: ['manager-table-qr'] })
    }

    const invalidateManagerInventory = () => {
      void queryClient.invalidateQueries({ queryKey: ['manager-inventory'] })
    }

    const invalidateManagerMenu = () => {
      void queryClient.invalidateQueries({ queryKey: ['manager-catalog'] })
      void queryClient.invalidateQueries({ queryKey: ['manager-menu-options'] })
    }

    const invalidateManagerOperations = () => {
      void queryClient.invalidateQueries({ queryKey: ['manager-kitchen'] })
    }

    const invalidateManagerStaffActivity = () => {
      void queryClient.invalidateQueries({ queryKey: ['manager-staff-activity'] })
    }

    const invalidateManagerReports = () => {
      void queryClient.invalidateQueries({ queryKey: ['manager-reports'] })
      void queryClient.invalidateQueries({ queryKey: ['manager-overview-sales'] })
      void queryClient.invalidateQueries({ queryKey: ['manager-report-insights'] })
    }

    const invalidateManagerOffers = () => {
      void queryClient.invalidateQueries({ queryKey: ['manager-offers'] })
    }

    const invalidateManagerLoyalty = () => {
      void queryClient.invalidateQueries({ queryKey: ['manager-loyalty'] })
      void queryClient.invalidateQueries({ queryKey: ['customer-loyalty-tiers'] })
      void queryClient.invalidateQueries({ queryKey: ['loyalty-members'] })
    }

    const invalidateManagerPayments = () => {
      void queryClient.invalidateQueries({ queryKey: ['manager-payments'] })
    }

    connection.on('MenuUpdated', (payload: { restaurantId?: string; action?: string | null }) => {
      if (
        disposed ||
        !payload ||
        payload.restaurantId?.toLowerCase() !== restaurantId.toLowerCase()
      ) {
        return
      }
      if (kitchenPrefix) {
        void queryClient.invalidateQueries({ queryKey: kitchenPrefix })
      }
      if (roleId === 'manager') {
        invalidateManagerMenu()
        if (payload.action === 'recipe_updated' || payload.action === 'option_recipe_updated') {
          invalidateManagerInventory()
        }
      }
    })

    if (kitchenPrefix) {
      connection.on('KitchenUpdated', (payload: KitchenRealtimeEvent) => {
        if (
          disposed ||
          !payload ||
          payload.restaurantId?.toLowerCase() !== restaurantId.toLowerCase()
        ) {
          return
        }
        void queryClient.invalidateQueries({ queryKey: kitchenPrefix })

        if (roleId === 'manager') {
          if (payload.action === 'item_cancelled') {
            invalidateManagerStaffActivity()
          }
          if (payload.action === 'assignment_updated' || payload.action === 'station_updated') {
            void queryClient.invalidateQueries({ queryKey: ['manager-kitchen-assignments'] })
            void queryClient.invalidateQueries({ queryKey: ['manager-kitchen-stations'] })
          }
        }

        if (roleId === 'kitchen') {
          const assignedStations = queryClient.getQueryData<{ kitchenStationId?: string }[]>([
            'kitchen-live',
            userId,
            'stations',
          ])
          const targetsAssignedStation =
            !payload.kitchenStationIds?.length ||
            !assignedStations ||
            assignedStations.some((station) => {
              const stationId = station.kitchenStationId?.toLowerCase()
              return !!stationId && payload.kitchenStationIds!.some((id) => id.toLowerCase() === stationId)
            })

          if (
            targetsAssignedStation &&
            (payload.action === 'order_created' || payload.action === 'order_confirmed')
          ) {
            toast.info('Có món mới cần chế biến.', {
              toastId: 'kitchen-new-order',
            })
          } else if (payload.action === 'item_cancelled') {
            toast.info('Có món vừa được hủy.', {
              toastId: 'kitchen-item-cancelled',
            })
          } else if (payload.action === 'assignment_updated') {
            toast.info('Phân công trạm bếp vừa được cập nhật.', {
              toastId: 'kitchen-assignment-updated',
            })
          }
        }
      })
    }

    if (roleId === 'kitchen' || roleId === 'manager') {
      connection.on('InventoryUpdated', (payload: RestaurantStaffRealtimeEvent) => {
        if (
          disposed ||
          !payload ||
          payload.restaurantId?.toLowerCase() !== restaurantId.toLowerCase()
        ) {
          return
        }
        if (roleId === 'kitchen') {
          void queryClient.invalidateQueries({ queryKey: ['kitchen-live', 'ingredients'] })
        }
        if (roleId === 'manager') {
          invalidateManagerInventory()
        }
      })
    }

    if (roleId === 'manager') {
      connection.on('WaiterUpdated', (payload: RestaurantStaffRealtimeEvent) => {
        if (
          disposed ||
          !payload ||
          payload.restaurantId?.toLowerCase() !== restaurantId.toLowerCase()
        ) {
          return
        }
        if (payload.scope === 'tables') {
          invalidateManagerTables()
          invalidateManagerOperations()
          return
        }
        if (payload.scope === 'orders') {
          invalidateManagerOperations()
          invalidateManagerStaffActivity()
          return
        }
        if (payload.scope === 'staff-activity') {
          invalidateManagerStaffActivity()
          return
        }
        if (payload.scope === 'cash-collection') {
          invalidateManagerOperations()
          invalidateManagerReports()
          invalidateManagerPayments()
          return
        }
        if (payload.scope === 'reservations') {
          invalidateManagerTables()
          return
        }
        if (payload.scope === 'feedback') {
          void queryClient.invalidateQueries({ queryKey: ['feedbacks'] })
          void queryClient.invalidateQueries({ queryKey: ['feedback-summary'] })
        }
      })

      connection.on('CashierUpdated', (payload: RestaurantStaffRealtimeEvent) => {
        if (
          disposed ||
          !payload ||
          payload.restaurantId?.toLowerCase() !== restaurantId.toLowerCase()
        ) {
          return
        }
        if (payload.scope === 'tables') {
          invalidateManagerTables()
          invalidateManagerOperations()
          return
        }
        if (payload.scope === 'orders' || payload.scope === 'joint-bills') {
          invalidateManagerOperations()
          invalidateManagerStaffActivity()
          if (payload.action === 'joint_bill_paid') {
            invalidateManagerReports()
            invalidateManagerPayments()
            invalidateManagerLoyalty()
          }
          return
        }
        if (payload.scope === 'billing') {
          invalidateManagerStaffActivity()
          invalidateManagerOperations()
          invalidateManagerReports()
          invalidateManagerPayments()
          invalidateManagerLoyalty()
          return
        }
        if (payload.scope === 'takeaway') {
          invalidateManagerOperations()
          invalidateManagerReports()
          invalidateManagerPayments()
          return
        }
        if (payload.scope === 'shifts') {
          invalidateManagerReports()
          return
        }
        if (payload.scope === 'promotions' || payload.scope === 'vouchers') {
          invalidateManagerOffers()
          return
        }
        if (payload.scope === 'loyalty') {
          invalidateManagerLoyalty()
          return
        }
        if (payload.scope === 'tax-fees') {
          void queryClient.invalidateQueries({ queryKey: ['tax-fee-policies'] })
          return
        }
        if (payload.scope === 'payment-settings') {
          void queryClient.invalidateQueries({ queryKey: ['admin', 'payos'] })
          return
        }
        if (payload.scope === 'restaurant') {
          void queryClient.invalidateQueries({ queryKey: ['restaurant'] })
          void queryClient.invalidateQueries({ queryKey: ['restaurants'] })
        }
      })
    }

    if (roleId === 'cashier') {
      const invalidateCashierLedgerAndShift = () => {
        void queryClient.invalidateQueries({ queryKey: ['cashier', 'current-shift'] })
        void queryClient.invalidateQueries({ queryKey: ['cashier', 'cash-movement-shift'] })
        void queryClient.invalidateQueries({ queryKey: ['cashier', 'cash-movements'] })
        void queryClient.invalidateQueries({ queryKey: ['cashier', 'cash-ledger'] })
        void queryClient.invalidateQueries({ queryKey: ['cashier', 'shift-reports'] })
        void queryClient.invalidateQueries({ queryKey: ['cashier', 'shift-reconciliation'] })
      }

      connection.on('KitchenUpdated', (payload: KitchenRealtimeEvent) => {
        if (
          disposed ||
          !payload ||
          payload.restaurantId?.toLowerCase() !== restaurantId.toLowerCase()
        ) {
          return
        }
        if (payload.action === 'item_cancelled') {
          void queryClient.invalidateQueries({ queryKey: ['cashier', 'billing-queue'] })
          void queryClient.invalidateQueries({ queryKey: ['cashier', 'billing-areas'] })
          void queryClient.invalidateQueries({ queryKey: ['cashier', 'open-counter-tables'] })
        }
      })

      connection.on('CashierUpdated', (payload: RestaurantStaffRealtimeEvent) => {
        if (
          disposed ||
          !payload ||
          payload.restaurantId?.toLowerCase() !== restaurantId.toLowerCase()
        ) {
          return
        }

        if (tableBilling?.handle(payload)) {
          if (payload.action === 'joint_bill_paid' || payload.action === 'split_bill_paid') {
            invalidateCashierLedgerAndShift()
            void queryClient.invalidateQueries({ queryKey: ['loyalty-members'] })
          }
          return
        }

        if (payload.scope === 'takeaway') {
          void queryClient.invalidateQueries({ queryKey: ['cashier', 'takeaway-orders'] })
          void queryClient.invalidateQueries({
            predicate: (query) =>
              query.queryKey[0] === 'cashier' &&
              query.queryKey[1] === 'takeaway-refund-account' &&
              (!payload.orderId ||
                String(query.queryKey[4] ?? '').toLowerCase() === payload.orderId.toLowerCase()),
          })
          return
        }

        if (payload.scope === 'billing') {
          void queryClient.invalidateQueries({ queryKey: ['cashier', 'billing-queue'] })
          void queryClient.invalidateQueries({ queryKey: ['cashier', 'billing-areas'] })
          void queryClient.invalidateQueries({ queryKey: ['cashier', 'open-counter-tables'] })
          void queryClient.invalidateQueries({ queryKey: ['cashier', 'cash-handover'] })
          void queryClient.invalidateQueries({ queryKey: ['loyalty-members'] })
          invalidateCashierLedgerAndShift()
          void queryClient.invalidateQueries({
            predicate: (query) =>
              query.queryKey[0] === 'cashier' &&
              ((query.queryKey[1] === 'bill-details' &&
                (!payload.billId ||
                  String(query.queryKey[2] ?? '').toLowerCase() === payload.billId.toLowerCase())) ||
                (query.queryKey[1] === 'split-collections' &&
                  (!payload.billId ||
                    String(query.queryKey[3] ?? '').toLowerCase() === payload.billId.toLowerCase()))),
          })

          if (
            payload.action === 'payos_webhook' ||
            payload.action === 'payos_reconciled' ||
            !!payload.paymentId
          ) {
            window.dispatchEvent(
              new CustomEvent('cashier:payos-webhook', { detail: payload }),
            )
          }
          return
        }

        if (payload.scope === 'shifts') {
          invalidateCashierLedgerAndShift()
          return
        }

        if (payload.scope === 'tax-fees') {
          void queryClient.invalidateQueries({ queryKey: ['tax-fee-policies'] })
          void queryClient.invalidateQueries({ queryKey: ['cashier'] })
          return
        }
        if (payload.scope === 'tables') {
          void queryClient.invalidateQueries({ queryKey: ['cashier', 'billing-queue'] })
          void queryClient.invalidateQueries({ queryKey: ['cashier', 'billing-areas'] })
          void queryClient.invalidateQueries({ queryKey: ['cashier', 'open-counter-tables'] })
          void queryClient.invalidateQueries({ queryKey: ['cashier', 'reservations', restaurantId] })
          void queryClient.invalidateQueries({ queryKey: ['cashier', 'reservation-availability', restaurantId] })
          return
        }
        if (payload.scope === 'vouchers' || payload.scope === 'promotions') {
          void queryClient.invalidateQueries({ queryKey: ['cashier', 'vouchers'] })
          return
        }
        if (payload.scope === 'loyalty') {
          void queryClient.invalidateQueries({ queryKey: ['loyalty-members'] })
          void queryClient.invalidateQueries({ queryKey: ['cashier', 'joint-preview-member'] })
          void queryClient.invalidateQueries({ queryKey: ['cashier', 'bill-loyalty'] })
          return
        }
        if (payload.scope === 'restaurant') {
          void queryClient.invalidateQueries({ queryKey: ['restaurant'] })
          void queryClient.invalidateQueries({ queryKey: ['restaurants'] })
        }
      })

      connection.on('WaiterUpdated', (payload: RestaurantStaffRealtimeEvent) => {
        if (
          disposed ||
          !payload ||
          payload.restaurantId?.toLowerCase() !== restaurantId.toLowerCase()
        ) {
          return
        }
        if (payload.scope === 'tables') {
          void queryClient.invalidateQueries({ queryKey: ['cashier', 'billing-queue'] })
          void queryClient.invalidateQueries({ queryKey: ['cashier', 'billing-areas'] })
          void queryClient.invalidateQueries({ queryKey: ['cashier', 'open-counter-tables'] })
          void queryClient.invalidateQueries({ queryKey: ['cashier', 'reservations', restaurantId] })
          void queryClient.invalidateQueries({ queryKey: ['cashier', 'reservation-availability', restaurantId] })
          return
        }
        if (payload.scope !== 'reservations') {
          return
        }
        void queryClient.invalidateQueries({
          queryKey: ['cashier', 'reservations', restaurantId],
        })
        void queryClient.invalidateQueries({
          queryKey: ['cashier', 'reservation-availability', restaurantId],
        })

        const message =
          payload.action === 'created'
            ? 'Có yêu cầu đặt bàn mới từ khách hàng.'
            : payload.action === 'cancelled'
              ? 'Một lịch đặt bàn vừa được hủy.'
              : payload.action === 'expired'
                ? 'Có yêu cầu đặt bàn đã quá hạn duyệt.'
                : payload.action === 'no_show'
                  ? 'Có đặt bàn quá giờ giữ chỗ (Không đến).'
                  : null
        if (message) {
          toast.info(message, {
            toastId: `staff-reservation-${payload.reservationId ?? 'list'}-${payload.action}`,
          })
        }
      })
    }

    if (roleId === 'admin') {
      connection.on('CashierUpdated', (payload: RestaurantStaffRealtimeEvent) => {
        if (
          disposed ||
          !payload ||
          payload.restaurantId?.toLowerCase() !== restaurantId.toLowerCase()
        ) {
          return
        }
        if (payload.scope === 'tax-fees') {
          void queryClient.invalidateQueries({ queryKey: ['tax-fee-policies'] })
          return
        }
        if (payload.scope === 'payment-settings') {
          void queryClient.invalidateQueries({ queryKey: ['admin', 'payos'] })
          return
        }
        if (payload.scope === 'restaurant') {
          void queryClient.invalidateQueries({ queryKey: ['restaurant'] })
          void queryClient.invalidateQueries({ queryKey: ['restaurants'] })
        }
      })

      connection.on('WaiterUpdated', (payload: RestaurantStaffRealtimeEvent) => {
        if (
          disposed ||
          !payload ||
          payload.restaurantId?.toLowerCase() !== restaurantId.toLowerCase()
        ) {
          return
        }
        if (payload.scope === 'staff-activity') {
          void queryClient.invalidateQueries({ queryKey: ['users'] })
          void queryClient.invalidateQueries({ queryKey: ['roles'] })
          void queryClient.invalidateQueries({ queryKey: ['user-roles'] })
          return
        }
        if (payload.scope === 'notifications-admin') {
          void queryClient.invalidateQueries({ queryKey: ['admin-notifications'] })
          return
        }
        if (payload.scope === 'tables') {
          void queryClient.invalidateQueries({ queryKey: ['areas'] })
          void queryClient.invalidateQueries({ queryKey: ['tables'] })
          void queryClient.invalidateQueries({ queryKey: ['table-qr'] })
          return
        }
        if (payload.scope === 'feedback') {
          void queryClient.invalidateQueries({ queryKey: ['feedbacks'] })
          void queryClient.invalidateQueries({ queryKey: ['feedback-summary'] })
        }
      })
    }

    connection.onreconnecting(() => {
      if (!disposed) setHubConnected('staff', false)
    })

    connection.onreconnected(() => {
      if (disposed) return
      setHubConnected('staff', true)
      if (kitchenPrefix) {
        void queryClient.invalidateQueries({ queryKey: kitchenPrefix })
      }
      if (roleId === 'manager') {
        invalidateManagerTables()
        invalidateManagerInventory()
        invalidateManagerMenu()
        invalidateManagerStaffActivity()
        invalidateManagerReports()
        invalidateManagerPayments()
        invalidateManagerOffers()
        invalidateManagerLoyalty()
        void queryClient.invalidateQueries({ queryKey: ['customer-loyalty-tiers'] })
        void queryClient.invalidateQueries({ queryKey: ['manager-kitchen-assignments'] })
        void queryClient.invalidateQueries({ queryKey: ['manager-kitchen-stations'] })
        void queryClient.invalidateQueries({ queryKey: ['tax-fee-policies'] })
        void queryClient.invalidateQueries({ queryKey: ['admin', 'payos'] })
        void queryClient.invalidateQueries({ queryKey: ['restaurant'] })
      }
      if (roleId === 'cashier') {
        void queryClient.invalidateQueries({ queryKey: ['cashier'] })
        void queryClient.invalidateQueries({ queryKey: ['loyalty-members'] })
        void queryClient.invalidateQueries({ queryKey: ['tax-fee-policies'] })
      }
      if (roleId === 'admin') {
        void queryClient.invalidateQueries({ queryKey: ['tax-fee-policies'] })
        void queryClient.invalidateQueries({ queryKey: ['admin', 'payos'] })
        void queryClient.invalidateQueries({ queryKey: ['users'] })
        void queryClient.invalidateQueries({ queryKey: ['user-roles'] })
        void queryClient.invalidateQueries({ queryKey: ['roles'] })
        void queryClient.invalidateQueries({ queryKey: ['areas'] })
        void queryClient.invalidateQueries({ queryKey: ['tables'] })
        void queryClient.invalidateQueries({ queryKey: ['table-qr'] })
        void queryClient.invalidateQueries({ queryKey: ['admin-notifications'] })
        void queryClient.invalidateQueries({ queryKey: ['restaurant'] })
        void queryClient.invalidateQueries({ queryKey: ['restaurants'] })
      }
    })

    async function start() {
      try {
        await connection.start()
        if (disposed) {
          await connection.stop()
        } else {
          setHubConnected('staff', true)
          if (kitchenPrefix) {
            void queryClient.invalidateQueries({ queryKey: kitchenPrefix })
          }
          if (roleId === 'manager') {
            void queryClient.invalidateQueries({ queryKey: ['manager-kitchen-assignments'] })
            void queryClient.invalidateQueries({ queryKey: ['manager-kitchen-stations'] })
          }
          if (roleId === 'cashier') {
            void queryClient.invalidateQueries({ queryKey: ['cashier'] })
          }
        }
      } catch {
        setHubConnected('staff', false)
        if (!disposed) retryTimer = window.setTimeout(() => void start(), 5000)
      }
    }
    connection.onclose(() => {
      setHubConnected('staff', false)
      if (!disposed) retryTimer = window.setTimeout(() => void start(), 5000)
    })
    void start()

    return () => {
      disposed = true
      setHubConnected('staff', false)
      window.clearTimeout(retryTimer)
      tableBilling?.dispose()
      void connection.stop().catch(() => {})
    }
  }, [active, queryClient, restaurantId, roleId, userId])
}
