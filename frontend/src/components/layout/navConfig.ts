import {
  LayoutDashboard,
  Building2,
  Layers,
  Users,
  UserCheck,
  CreditCard,
  Receipt,
  MessageSquareWarning,
  Bell,
  BarChart3,
  FileClock,
  Settings,
  UserCircle,
  Home,
  DoorOpen,
  BedDouble,
  CalendarCheck,
  Wallet,
  Wrench,
  UserPlus,
  Megaphone,
  FileText,
  Package,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react'
import type { UserRole } from '@/types'

export interface NavItem {
  label: string
  to?: string
  icon: LucideIcon
  badge?: string
  children?: { label: string; to: string }[]
}

export const ROLE_NAV_CONFIG: Record<UserRole, NavItem[]> = {
  SUPER_ADMIN: [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    {
      label: 'Properties',
      icon: Building2,
      children: [
        { label: 'All Properties', to: '/admin/properties' },
        { label: 'Property Types', to: '/admin/property-types' },
      ],
    },
    { label: 'Manager Management', to: '/admin/managers', icon: UserCheck },
    { label: 'Customer Management', to: '/admin/customers', icon: Users },
    {
      label: 'Subscriptions',
      icon: Package,
      children: [
        { label: 'Subscription Plans', to: '/admin/subscription-plans' },
        { label: 'Active Subscriptions', to: '/admin/subscriptions' },
      ],
    },
    {
      label: 'Finance',
      icon: CreditCard,
      children: [
        { label: 'Payment Management', to: '/admin/payments' },
        { label: 'Transaction History', to: '/admin/transactions' },
        { label: 'Electricity Billing', to: '/admin/electricity' },
      ],
    },
    { label: 'Complaints', to: '/admin/complaints', icon: MessageSquareWarning },
    { label: 'Notifications', to: '/admin/notifications', icon: Bell },
    { label: 'Reports & Analytics', to: '/admin/reports', icon: BarChart3 },
    { label: 'Audit Logs', to: '/admin/audit-logs', icon: FileClock },
    { label: 'Role Permissions', to: '/admin/permissions', icon: ShieldCheck },
    { label: 'System Settings', to: '/admin/settings', icon: Settings },
    { label: 'Profile Settings', to: '/admin/profile', icon: UserCircle },
  ],
  MANAGER: [
    { label: 'Dashboard', to: '/manager/dashboard', icon: LayoutDashboard },
    {
      label: 'Property Structure',
      icon: Building2,
      children: [
        { label: 'My Properties', to: '/manager/properties' },
        { label: 'Buildings / Blocks', to: '/manager/buildings' },
        { label: 'Floors', to: '/manager/floors' },
        { label: 'Rooms / Flats', to: '/manager/rooms' },
        { label: 'Bed Management', to: '/manager/beds' },
      ],
    },
    {
      label: 'Tenants & Bookings',
      icon: Users,
      children: [
        { label: 'Customer Management', to: '/manager/customers' },
        { label: 'Tenant Onboarding', to: '/manager/onboarding' },
        { label: 'Booking & Allocation', to: '/manager/bookings' },
      ],
    },
    {
      label: 'Rent & Collections',
      icon: Wallet,
      children: [
        { label: 'Rent Management', to: '/manager/rent' },
        { label: 'Electricity by Room', to: '/manager/electricity' },
        { label: 'Payment Collection', to: '/manager/payments' },
      ],
    },
    { label: 'Maintenance', to: '/manager/maintenance', icon: Wrench },
    { label: 'Complaints', to: '/manager/complaints', icon: MessageSquareWarning },
    { label: 'Visitor Management', to: '/manager/visitors', icon: UserPlus },
    { label: 'Announcements', to: '/manager/announcements', icon: Megaphone },
    { label: 'Notifications', to: '/manager/notifications', icon: Bell },
    { label: 'Reports', to: '/manager/reports', icon: BarChart3 },
    { label: 'Profile Settings', to: '/manager/profile', icon: UserCircle },
  ],
  CUSTOMER: [
    { label: 'Dashboard', to: '/customer/dashboard', icon: LayoutDashboard },
    { label: 'My Property', to: '/customer/property', icon: Home },
    { label: 'My Room / Flat', to: '/customer/room', icon: DoorOpen },
    {
      label: 'Rent & Payments',
      icon: Receipt,
      children: [
        { label: 'Rent Details', to: '/customer/rent' },
        { label: 'Electricity Bill', to: '/customer/electricity' },
        { label: 'Pay Rent', to: '/customer/pay-rent' },
        { label: 'Payment History', to: '/customer/payments' },
      ],
    },
    { label: 'Maintenance Requests', to: '/customer/maintenance', icon: Wrench },
    { label: 'Complaints', to: '/customer/complaints', icon: MessageSquareWarning },
    { label: 'Visitor Information', to: '/customer/visitors', icon: CalendarCheck },
    { label: 'Announcements', to: '/customer/announcements', icon: Megaphone },
    { label: 'Notifications', to: '/customer/notifications', icon: Bell },
    { label: 'My Documents', to: '/customer/documents', icon: FileText },
    { label: 'Profile Settings', to: '/customer/profile', icon: UserCircle },
  ],
}

export const ROLE_META: Record<UserRole, { label: string; homePath: string; badge: string }> = {
  SUPER_ADMIN: { label: 'Super Admin', homePath: '/admin/dashboard', badge: 'Platform Admin' },
  MANAGER: { label: 'Property Manager', homePath: '/manager/dashboard', badge: 'Operations' },
  CUSTOMER: { label: 'Resident Portal', homePath: '/customer/dashboard', badge: 'Tenant' },
}

export type ManagedRole = 'MANAGER' | 'CUSTOMER'
export type RoleMenuPermissions = Record<ManagedRole, Record<string, boolean>>

export const LOCKED_PERMISSION_PATHS = new Set<string>([
  '/manager/dashboard',
  '/manager/profile',
  '/customer/dashboard',
  '/customer/profile',
])

export function buildDefaultRolePermissions(): RoleMenuPermissions {
  const buildFor = (role: ManagedRole) => {
    const map: Record<string, boolean> = {}
    ROLE_NAV_CONFIG[role].forEach((item) => {
      if (item.to) map[item.to] = true
      item.children?.forEach((c) => {
        map[c.to] = true
      })
    })
    return map
  }
  return {
    MANAGER: buildFor('MANAGER'),
    CUSTOMER: buildFor('CUSTOMER'),
  }
}

export const DEFAULT_ROLE_PERMISSIONS: RoleMenuPermissions = buildDefaultRolePermissions()

export function filterNavByPermissions(
  items: NavItem[],
  role: UserRole,
  rolePermissions: RoleMenuPermissions
): NavItem[] {
  if (role === 'SUPER_ADMIN') return items
  const perms = rolePermissions[role] ?? {}
  const isAllowed = (path: string) => LOCKED_PERMISSION_PATHS.has(path) || perms[path] !== false

  return items.reduce<NavItem[]>((acc, item) => {
    if (item.to) {
      if (isAllowed(item.to)) acc.push(item)
      return acc
    }
    if (item.children) {
      const allowedChildren = item.children.filter((c) => isAllowed(c.to))
      if (allowedChildren.length > 0) {
        acc.push({ ...item, children: allowedChildren })
      }
    }
    return acc
  }, [])
}

export { Layers, BedDouble }
