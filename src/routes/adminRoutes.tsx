import { DashboardPage } from '../features/admin/dashboard/pages/DashboardPage'
import { PaymentMethodsPage } from '../features/admin/payment-methods/pages/PaymentMethodsPage'
import { RestaurantInfoPage } from '../features/admin/restaurant-info/pages/RestaurantInfoPage'
import { TaxFeesPage } from '../features/admin/tax-fees/pages/TaxFeesPage'
import { RolesPage } from '../features/admin/roles/pages/RolesPage'
import { UsersPage } from '../features/admin/users/pages/UsersPage'
import { ProfilePage } from '../features/profile/pages/ProfilePage'
import { Link, type RouteObject } from 'react-router-dom'
import { NotificationAdminPage } from '../features/admin/notifications/pages/NotificationAdminPage'
import { StaffLayout } from '../layouts/staff/StaffLayout'

export const adminRoute: RouteObject = {
  path: '/admin',
  element: <StaffLayout role="admin" />,
  children: [
    { index: true, element: <DashboardPage /> },
    { path: 'profile', element: <ProfilePage /> },
    { path: 'users', element: <UsersPage /> },
    { path: 'roles', element: <RolesPage /> },
    { path: 'tax-fees', element: <TaxFeesPage /> },
    { path: 'payment-methods', element: <PaymentMethodsPage /> },
    { path: 'notifications', element: <NotificationAdminPage /> },
    { path: 'restaurant', element: <RestaurantInfoPage /> },
    {
      path: '*',
      element: (
        <div className="p-6">
          <h1 className="text-xl font-semibold">
            Không tìm thấy trang quản trị
          </h1>
          <Link to="/admin" className="mt-4 inline-block text-emerald-700">
            Về tổng quan
          </Link>
        </div>
      ),
    },
  ],
}
