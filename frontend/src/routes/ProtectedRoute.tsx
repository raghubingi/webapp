import * as React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { LOCKED_PERMISSION_PATHS } from '@/components/layout/navConfig'
import { useAppStore } from '@/store/useAppStore'
import { useAuthStore } from '@/store/useAuthStore'
import type { UserRole } from '@/types'

export function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles: UserRole[]
  children: React.ReactNode
}) {
  const { isAuthenticated, currentUser, sessionExpired } = useAuthStore()
  const { rolePermissions } = useAppStore()
  const location = useLocation()

  if (sessionExpired) {
    return <Navigate to="/session-expired" state={{ from: location }} replace />
  }

  if (!isAuthenticated || !currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (!allowedRoles.includes(currentUser.role)) {
    return <Navigate to="/access-denied" replace />
  }

  if (currentUser.role !== 'SUPER_ADMIN' && !LOCKED_PERMISSION_PATHS.has(location.pathname)) {
    const perms = rolePermissions[currentUser.role]
    if (perms && perms[location.pathname] === false) {
      return <Navigate to="/access-denied" replace />
    }
  }

  return <>{children}</>
}
