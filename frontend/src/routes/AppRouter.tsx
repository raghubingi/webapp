import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { PublicLayout } from '@/layouts/PublicLayout'
import { AdminLayout } from '@/layouts/AdminLayout'
import { ManagerLayout } from '@/layouts/ManagerLayout'
import { CustomerLayout } from '@/layouts/CustomerLayout'
import { ProtectedRoute } from '@/routes/ProtectedRoute'

import { LandingPage } from '@/pages/public/LandingPage'
import {
  AboutPage,
  ContactPage,
  FeaturesPage,
  PricingPublicPage,
  PropertyTypesPublicPage,
} from '@/pages/public/PublicPages'
import {
  AccessDeniedPage,
  DemoRoleSelectionPage,
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
  SessionExpiredPage,
} from '@/features/authentication/AuthPages'

import { AdminDashboard } from '@/pages/super-admin/AdminDashboard'
import { AdminPropertiesPage } from '@/pages/super-admin/AdminPropertiesPage'
import { AdminPropertyTypesPage } from '@/pages/super-admin/AdminPropertyTypesPage'
import { AdminManagersPage } from '@/pages/super-admin/AdminManagersPage'
import { AdminCustomersPage } from '@/pages/super-admin/AdminCustomersPage'
import { AdminSubscriptionPlansPage, AdminSubscriptionsPage } from '@/pages/super-admin/AdminSubscriptionsPage'
import { AdminElectricityPage, AdminPaymentsPage } from '@/pages/super-admin/AdminFinancePage'
import { AdminPermissionsPage } from '@/pages/super-admin/AdminPermissionsPage'
import {
  AdminAuditLogsPage,
  AdminComplaintsPage,
  AdminReportsPage,
  AdminSettingsPage,
} from '@/pages/super-admin/AdminOperationsPage'

import { ManagerDashboard } from '@/pages/manager/ManagerDashboard'
import {
  ManagerBedsPage,
  ManagerBuildingsPage,
  ManagerFloorsPage,
  ManagerPropertiesPage,
  ManagerRoomsPage,
} from '@/pages/manager/ManagerStructurePages'
import {
  ManagerBookingsPage,
  ManagerCustomersPage,
  ManagerOnboardingPage,
} from '@/pages/manager/ManagerTenantsPages'
import { ManagerElectricityPage, ManagerPaymentsPage, ManagerRentPage } from '@/pages/manager/ManagerFinancePages'
import {
  ManagerAnnouncementsPage,
  ManagerComplaintsPage,
  ManagerMaintenancePage,
  ManagerReportsPage,
  ManagerVisitorsPage,
} from '@/pages/manager/ManagerOperationsPages'

import { CustomerDashboard } from '@/pages/customer/CustomerDashboard'
import {
  CustomerDocumentsPage,
  CustomerPropertyPage,
  CustomerRoomPage,
} from '@/pages/customer/CustomerPropertyPages'
import {
  CustomerElectricityPage,
  CustomerPaymentHistoryPage,
  CustomerPayRentPage,
  CustomerRentPage,
} from '@/pages/customer/CustomerBillingPages'
import {
  CustomerAnnouncementsPage,
  CustomerComplaintsPage,
  CustomerMaintenancePage,
  CustomerVisitorsPage,
} from '@/pages/customer/CustomerSupportPages'

import { NotificationsPage, ProfileSettingsPage } from '@/components/common/SharedRolePages'

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Marketing Website */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/property-types" element={<PropertyTypesPublicPage />} />
          <Route path="/pricing" element={<PricingPublicPage />} />
          <Route path="/contact" element={<ContactPage />} />
        </Route>

        {/* Authentication & Role Selection */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/demo-roles" element={<DemoRoleSelectionPage />} />
        <Route path="/access-denied" element={<AccessDeniedPage />} />
        <Route path="/session-expired" element={<SessionExpiredPage />} />

        {/* ROLE 1: SUPER ADMIN */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="properties" element={<AdminPropertiesPage />} />
          <Route path="property-types" element={<AdminPropertyTypesPage />} />
          <Route path="managers" element={<AdminManagersPage />} />
          <Route path="customers" element={<AdminCustomersPage />} />
          <Route path="subscription-plans" element={<AdminSubscriptionPlansPage />} />
          <Route path="subscriptions" element={<AdminSubscriptionsPage />} />
          <Route path="payments" element={<AdminPaymentsPage mode="payments" />} />
          <Route path="transactions" element={<AdminPaymentsPage mode="transactions" />} />
          <Route path="electricity" element={<AdminElectricityPage />} />
          <Route path="complaints" element={<AdminComplaintsPage />} />
          <Route path="notifications" element={<NotificationsPage role="SUPER_ADMIN" />} />
          <Route path="reports" element={<AdminReportsPage />} />
          <Route path="audit-logs" element={<AdminAuditLogsPage />} />
          <Route path="permissions" element={<AdminPermissionsPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
          <Route path="profile" element={<ProfileSettingsPage />} />
        </Route>

        {/* ROLE 2: MANAGER */}
        <Route
          path="/manager"
          element={
            <ProtectedRoute allowedRoles={['MANAGER']}>
              <ManagerLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<ManagerDashboard />} />
          <Route path="properties" element={<ManagerPropertiesPage />} />
          <Route path="buildings" element={<ManagerBuildingsPage />} />
          <Route path="floors" element={<ManagerFloorsPage />} />
          <Route path="rooms" element={<ManagerRoomsPage />} />
          <Route path="beds" element={<ManagerBedsPage />} />
          <Route path="customers" element={<ManagerCustomersPage />} />
          <Route path="onboarding" element={<ManagerOnboardingPage />} />
          <Route path="bookings" element={<ManagerBookingsPage />} />
          <Route path="rent" element={<ManagerRentPage />} />
          <Route path="electricity" element={<ManagerElectricityPage />} />
          <Route path="payments" element={<ManagerPaymentsPage />} />
          <Route path="maintenance" element={<ManagerMaintenancePage />} />
          <Route path="complaints" element={<ManagerComplaintsPage />} />
          <Route path="visitors" element={<ManagerVisitorsPage />} />
          <Route path="announcements" element={<ManagerAnnouncementsPage />} />
          <Route path="notifications" element={<NotificationsPage role="MANAGER" />} />
          <Route path="reports" element={<ManagerReportsPage />} />
          <Route path="profile" element={<ProfileSettingsPage />} />
        </Route>

        {/* ROLE 3: CUSTOMER */}
        <Route
          path="/customer"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <CustomerLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<CustomerDashboard />} />
          <Route path="property" element={<CustomerPropertyPage />} />
          <Route path="room" element={<CustomerRoomPage />} />
          <Route path="rent" element={<CustomerRentPage />} />
          <Route path="electricity" element={<CustomerElectricityPage />} />
          <Route path="pay-rent" element={<CustomerPayRentPage />} />
          <Route path="payments" element={<CustomerPaymentHistoryPage />} />
          <Route path="maintenance" element={<CustomerMaintenancePage />} />
          <Route path="complaints" element={<CustomerComplaintsPage />} />
          <Route path="visitors" element={<CustomerVisitorsPage />} />
          <Route path="announcements" element={<CustomerAnnouncementsPage />} />
          <Route path="notifications" element={<NotificationsPage role="CUSTOMER" />} />
          <Route path="documents" element={<CustomerDocumentsPage />} />
          <Route path="profile" element={<ProfileSettingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
