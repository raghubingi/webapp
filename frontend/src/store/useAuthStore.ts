import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { UserAccount, UserRole } from '@/types'
import { DEMO_PASSWORD, SEED_USERS } from '@/services/mock/seedData'

const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:5116/api'

interface AuthState {
  currentUser: UserAccount | null
  users: UserAccount[]
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  sessionExpired: boolean
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string; user?: UserAccount }>
  loginAsRole: (role: UserRole) => UserAccount
  registerDemoAccount: (payload: {
    name: string
    email: string
    phone: string
    password: string
    role?: UserRole
  }) => { ok: boolean; error?: string; user?: UserAccount }
  updateCurrentUser: (patch: Partial<UserAccount>) => void
  changeDemoPassword: (currentPassword: string, newPassword: string) => { ok: boolean; error?: string }
  logout: () => void
  triggerSessionExpired: () => void
  clearSessionExpired: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      currentUser: null,
      users: SEED_USERS,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      sessionExpired: false,

      login: async (email, password) => {
        const normalized = email.trim().toLowerCase()
        try {
          const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: normalized, password }),
          })
          const payload = await response.json().catch(() => null)
          if (!response.ok || !payload?.success || !payload?.data?.user) {
            return { ok: false, error: payload?.message || 'Invalid email or password.' }
          }
          const apiUser = payload.data.user as UserAccount
          const token = payload.data.accessToken as string
          const refresh = (payload.data.refreshToken as string) ?? null
          set({
            currentUser: { ...apiUser, passwordDemo: password },
            accessToken: token,
            refreshToken: refresh,
            isAuthenticated: true,
            sessionExpired: false,
          })
          // Verify protected Bearer endpoint in the background so DevTools shows Authorization header
          void fetch(`${API_BASE_URL}/auth/me`, {
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => undefined)
          return { ok: true, user: apiUser }
        } catch {
          // Fallback to local demo auth only if backend server is unreachable
          const found = get().users.find((u) => u.email.toLowerCase() === normalized)
          if (!found) {
            return { ok: false, error: 'Backend unreachable and no demo account found with this email.' }
          }
          if (found.passwordDemo !== password && password !== DEMO_PASSWORD) {
            return { ok: false, error: `Invalid demo password. Use "${DEMO_PASSWORD}" for all demo accounts.` }
          }
          if (found.status !== 'Active') {
            return { ok: false, error: 'This demo account is currently inactive.' }
          }
          set({ currentUser: found, accessToken: null, refreshToken: null, isAuthenticated: true, sessionExpired: false })
          return { ok: true, user: found }
        }
      },

      loginAsRole: (role) => {
        const found = get().users.find((u) => u.role === role) ?? SEED_USERS[0]
        set({ currentUser: found, isAuthenticated: true, sessionExpired: false })
        return found
      },

      registerDemoAccount: ({ name, email, phone, password, role = 'CUSTOMER' }) => {
        const exists = get().users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())
        if (exists) {
          return { ok: false, error: 'An account with this email already exists in demo storage.' }
        }
        const initials = name
          .split(' ')
          .map((p) => p[0])
          .join('')
          .toUpperCase()
          .slice(0, 2)
        const newUser: UserAccount = {
          id: `USR-${Date.now().toString(36).toUpperCase()}`,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          role,
          avatarInitials: initials || 'PM',
          status: 'Active',
          joinedDate: new Date().toISOString().slice(0, 10),
          passwordDemo: password || DEMO_PASSWORD,
          customerId: role === 'CUSTOMER' ? 'CUST-001' : undefined,
          managerId: role === 'MANAGER' ? 'MGR-001' : undefined,
          assignedPropertyIds: role === 'MANAGER' ? ['PROP-001', 'PROP-002', 'PROP-005'] : ['PROP-001'],
          notificationPreferences: {
            email: true,
            sms: false,
            push: true,
            rentReminders: true,
            maintenanceUpdates: true,
            announcements: true,
          },
        }
        set((state) => ({
          users: [...state.users, newUser],
          currentUser: newUser,
          isAuthenticated: true,
          sessionExpired: false,
        }))
        return { ok: true, user: newUser }
      },

      updateCurrentUser: (patch) => {
        const curr = get().currentUser
        if (!curr) return
        const updated = { ...curr, ...patch }
        set((state) => ({
          currentUser: updated,
          users: state.users.map((u) => (u.id === curr.id ? updated : u)),
        }))
      },

      changeDemoPassword: (currentPassword, newPassword) => {
        const curr = get().currentUser
        if (!curr) return { ok: false, error: 'Not signed in.' }
        if (curr.passwordDemo !== currentPassword) {
          return { ok: false, error: 'Current password does not match.' }
        }
        get().updateCurrentUser({ passwordDemo: newPassword })
        return { ok: true }
      },

      logout: () => set({ currentUser: null, accessToken: null, refreshToken: null, isAuthenticated: false, sessionExpired: false }),
      triggerSessionExpired: () => set({ currentUser: null, accessToken: null, refreshToken: null, isAuthenticated: false, sessionExpired: true }),
      clearSessionExpired: () => set({ sessionExpired: false }),
    }),
    {
      name: 'propmaster_auth_v1',
    }
  )
)
