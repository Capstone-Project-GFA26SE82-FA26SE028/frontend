import { ProfilePage } from '../features/profile/pages/ProfilePage'
import { CashierLayout } from '../layouts/cashier/CashierLayout'
import { CashShiftPage } from '../features/cashier/shifts/pages/CashShiftPage'
import { CashMovementsPage } from '../features/cashier/cash-movements/pages/CashMovementsPage'
import { ShiftReportsPage } from '../features/cashier/shift-reports/pages/ShiftReportsPage'
import { TableBillingPage } from '../features/cashier/table-billing/pages/TableBillingPage'
import { TakeawayOrdersPage } from '../features/cashier/takeaway-orders/pages/TakeawayOrdersPage'
import { CashierReservationsPage } from '../features/cashier/reservations/pages/CashierReservationsPage'
import { CashierLoyaltyPage } from '../features/cashier/loyalty/pages/CashierLoyaltyPage'

export const cashierRoute = {
  path: '/cashier',
  element: <CashierLayout />,
  children: [
    { index: true, element: <CashShiftPage /> },
    { path: 'table-billing', element: <TableBillingPage /> },
    { path: 'takeaway-orders', element: <TakeawayOrdersPage /> },
    { path: 'reservations', element: <CashierReservationsPage /> },
    { path: 'cash-movements', element: <CashMovementsPage /> },
    { path: 'shift-reports', element: <ShiftReportsPage /> },
    { path: 'profile', element: <ProfilePage /> },
    { path: 'loyalty', element: <CashierLoyaltyPage /> },
  ],
}
