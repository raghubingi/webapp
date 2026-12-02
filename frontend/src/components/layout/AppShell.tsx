import * as React from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Building2,
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  Search,
  Sun,
  UserCircle,
  X,
  RotateCcw,
  Sparkles,
  PanelLeftClose,
  PanelLeftOpen,
  Command,
} from 'lucide-react'
import { useAuthStore } from '@/store/useAuthStore'
import { useAppStore } from '@/store/useAppStore'
import { useThemeStore } from '@/store/useThemeStore'
import {
  ROLE_META,
  ROLE_NAV_CONFIG,
  filterNavByPermissions,
  type NavItem,
} from '@/components/layout/navConfig'
import type { UserRole } from '@/types'
import { cn } from '@/utils/cn'
import { toast } from 'sonner'
import { formatDateTime } from '@/utils/formatters'

export function AppShell({ role }: { role: UserRole }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { currentUser, logout, loginAsRole } = useAuthStore()
  const { notifications, markNotificationRead, markAllNotificationsRead, resetDemoData, rolePermissions } = useAppStore()
  const { theme, toggleTheme } = useThemeStore()

  const [collapsed, setCollapsed] = React.useState(false)
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const [openGroups, setOpenGroups] = React.useState<Record<string, boolean>>({
    Properties: true,
    Subscriptions: false,
    Finance: false,
    'Property Structure': true,
    'Tenants & Bookings': true,
    'Rent & Collections': true,
    'Rent & Payments': true,
  })
  const [searchQuery, setSearchQuery] = React.useState('')
  const [searchFocused, setSearchFocused] = React.useState(false)
  const [notifOpen, setNotifOpen] = React.useState(false)
  const [profileOpen, setProfileOpen] = React.useState(false)
  const [flashingKey, setFlashingKey] = React.useState<string | null>(null)
  const [contentSweepId, setContentSweepId] = React.useState(0)
  const flashTimerRef = React.useRef<number | null>(null)

  const navItems = React.useMemo(
    () => filterNavByPermissions(ROLE_NAV_CONFIG[role], role, rolePermissions),
    [role, rolePermissions]
  )
  const roleMeta = ROLE_META[role]

  const roleNotifications = React.useMemo(
    () =>
      notifications.filter(
        (n) =>
          (n.targetRole === role || n.targetRole === 'ALL') &&
          (!n.targetUserId || n.targetUserId === currentUser?.customerId)
      ),
    [notifications, role, currentUser]
  )
  const unreadCount = roleNotifications.filter((n) => !n.read).length

  const flatRoutes = React.useMemo(() => {
    const list: { label: string; to: string; group?: string }[] = []
    navItems.forEach((item) => {
      if (item.to) list.push({ label: item.label, to: item.to })
      item.children?.forEach((c) => list.push({ label: c.label, to: c.to, group: item.label }))
    })
    return list
  }, [navItems])

  const dockItems = React.useMemo(() => {
    const items: { label: string; to: string; icon: NavItem['icon'] }[] = []
    navItems.forEach((item) => {
      if (item.to) {
        items.push({ label: item.label, to: item.to, icon: item.icon })
      } else if (item.children && item.children.length > 0) {
        items.push({ label: item.label, to: item.children[0].to, icon: item.icon })
      }
    })
    return items.slice(0, 5)
  }, [navItems])

  const searchResults = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return []
    return flatRoutes.filter(
      (r) => r.label.toLowerCase().includes(q) || r.group?.toLowerCase().includes(q)
    )
  }, [flatRoutes, searchQuery])

  React.useEffect(() => {
    setMobileOpen(false)
    setNotifOpen(false)
    setProfileOpen(false)
  }, [location.pathname])

  React.useEffect(() => {
    return () => {
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current)
    }
  }, [])

  const triggerNavMotion = React.useCallback((key: string, hashTarget?: string) => {
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current)
    setFlashingKey(key)
    setContentSweepId((id) => id + 1)

    if (hashTarget) {
      const el = document.getElementById(hashTarget)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    flashTimerRef.current = window.setTimeout(() => {
      setFlashingKey(null)
    }, 580)
  }, [])

  const toggleGroup = (label: string) => {
    setOpenGroups((prev) => ({ ...prev, [label]: !prev[label] }))
  }

  const handleLogout = () => {
    logout()
    toast.success('Signed out of demo session.')
    navigate('/login')
  }

  const handleQuickRoleSwitch = (nextRole: UserRole) => {
    loginAsRole(nextRole)
    toast.info(`Switched demo session to ${ROLE_META[nextRole].label}`)
    window.location.assign(ROLE_META[nextRole].homePath)
  }

  const renderNavItem = (item: NavItem) => {
    const Icon = item.icon
    if (item.children && item.children.length > 0) {
      const isChildActive = item.children.some((c) => location.pathname.startsWith(c.to))
      const isOpen = openGroups[item.label] ?? isChildActive

      return (
        <div key={item.label} className="space-y-1">
          <button
            onClick={() => {
              if (collapsed) {
                setCollapsed(false)
                setOpenGroups((prev) => ({ ...prev, [item.label]: true }))
              } else {
                toggleGroup(item.label)
              }
            }}
            className={cn(
              'group flex items-center rounded-xl text-[13px] font-semibold transition-all duration-200',
              collapsed ? 'mx-auto h-11 w-11 justify-center px-0' : 'w-full justify-between px-2.5 py-2',
              isChildActive
                ? 'bg-white/[0.12] text-white border border-white/15 shadow-sm'
                : 'text-slate-300/90 hover:bg-white/[0.08] hover:text-white border border-transparent'
            )}
            title={collapsed ? item.label : undefined}
          >
            <span className={cn('flex items-center min-w-0', collapsed ? 'justify-center' : 'gap-3')}>
              <span
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all duration-200',
                  isChildActive
                    ? 'bg-[#0F766E]/90 text-white shadow-sm ring-1 ring-white/20'
                    : 'bg-white/[0.07] text-teal-300/85 group-hover:bg-[#0F766E]/35 group-hover:text-teal-200'
                )}
              >
                <Icon className="h-4 w-4 icon-hover-pop" />
              </span>
              {!collapsed && <span className="truncate">{item.label}</span>}
            </span>
            {!collapsed && (
              <ChevronDown
                className={cn(
                  'h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200',
                  isOpen && 'rotate-180 text-teal-300'
                )}
              />
            )}
          </button>

          <AnimatePresence initial={false}>
            {!collapsed && isOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden pl-11 pr-2 space-y-0.5"
              >
                {item.children.map((child) => (
                  <NavLink
                    key={child.to}
                    to={child.to}
                    onClick={() => triggerNavMotion(child.to)}
                    className={({ isActive }) =>
                      cn(
                        'relative flex items-center gap-2 rounded-lg px-3 py-2 text-[12.5px] font-medium transition-all duration-150 active:scale-[0.98]',
                        flashingKey === child.to && 'nav-flash-sweep',
                        isActive
                          ? 'bg-gradient-to-r from-[#0F766E]/90 to-[#0D9488]/85 text-white shadow-sm ring-1 ring-white/20 backdrop-blur-md'
                          : 'text-slate-300/85 hover:bg-white/[0.07] hover:text-white hover:translate-x-0.5'
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={cn(
                            'h-1.5 w-1.5 rounded-full transition-colors',
                            isActive ? 'bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.8)]' : 'bg-slate-500'
                          )}
                        />
                        <span className="truncate">{child.label}</span>
                      </>
                    )}
                  </NavLink>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )
    }

    return (
      <NavLink
        key={item.label}
        to={item.to!}
        title={collapsed ? item.label : undefined}
        onClick={() => triggerNavMotion(item.to!)}
        className={({ isActive }) =>
          cn(
            'group relative flex items-center rounded-xl text-[13px] font-semibold transition-all duration-200 active:scale-[0.98]',
            collapsed ? 'mx-auto h-11 w-11 justify-center px-0' : 'gap-3 px-2.5 py-2',
            flashingKey === item.to && 'nav-flash-sweep',
            isActive
              ? 'bg-gradient-to-r from-[#0F766E]/90 to-[#0D9488]/85 text-white shadow-md shadow-teal-950/40 ring-1 ring-white/20 backdrop-blur-md'
              : 'text-slate-300/90 hover:bg-white/[0.08] hover:text-white'
          )
        }
      >
        {({ isActive }) => (
          <>
            <span
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all duration-200',
                isActive
                  ? 'bg-white/20 text-white'
                  : 'bg-white/[0.07] text-teal-300/85 group-hover:bg-[#0F766E]/35 group-hover:text-teal-200'
              )}
            >
              <Icon className="h-4 w-4 icon-hover-pop" />
            </span>
            {!collapsed && <span className="truncate">{item.label}</span>}
          </>
        )}
      </NavLink>
    )
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#0C1214]/95 via-[#0F2426]/90 to-[#0F766E]/90 backdrop-blur-2xl backdrop-saturate-150 text-white rounded-none lg:rounded-2xl border-r lg:border border-white/20 dark:border-white/10 shadow-[0_20px_50px_-12px_rgba(12,18,20,0.35),inset_0_1px_0_0_rgba(255,255,255,0.18)] overflow-hidden">
      {/* Brand Header */}
      <div
        className={cn(
          'flex h-16 items-center border-b border-white/15 bg-white/[0.03]',
          collapsed ? 'justify-center px-2' : 'justify-between px-4'
        )}
      >
        {!collapsed ? (
          <Link
            to={roleMeta.homePath}
            onClick={() => triggerNavMotion(roleMeta.homePath)}
            className="group flex items-center gap-3 min-w-0"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#14B8A6] to-[#0F766E] text-white shadow-lg shadow-teal-900/40 ring-1 ring-white/25 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold tracking-tight text-white truncate">PropMaster</p>
              <p className="text-[10px] font-bold uppercase tracking-widest text-teal-300/90 truncate">
                {roleMeta.badge}
              </p>
            </div>
          </Link>
        ) : null}
        <button
          onClick={() => setCollapsed((c) => !c)}
          className={cn(
            'hidden lg:inline-flex items-center justify-center rounded-xl bg-white/10 border border-white/15 text-slate-200 hover:bg-[#0F766E] hover:border-teal-400/50 hover:text-white transition-all',
            collapsed ? 'h-10 w-10' : 'h-8 w-8'
          )}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label="Toggle sidebar"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 border border-white/15 text-slate-200 hover:bg-white/20"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Nav List */}
      <nav className={cn('flex-1 overflow-y-auto py-4 space-y-1.5', collapsed ? 'px-2' : 'px-3')}>
        {navItems.map(renderNavItem)}
      </nav>

      {/* Bottom Demo Role Switcher & Reset */}
      {!collapsed && (
        <div className="border-t border-white/15 p-3 space-y-2 bg-white/[0.04] backdrop-blur-md">
          <div className="rounded-xl bg-white/[0.06] border border-white/15 p-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-teal-300 mb-2 flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 text-amber-400" /> Switch Portal View
            </p>
            <div className="grid grid-cols-3 gap-1">
              {(['SUPER_ADMIN', 'MANAGER', 'CUSTOMER'] as UserRole[]).map((r) => (
                <button
                  key={r}
                  onClick={() => handleQuickRoleSwitch(r)}
                  className={cn(
                    'rounded-lg px-1.5 py-1.5 text-[10px] font-bold transition-all',
                    r === role
                      ? 'bg-gradient-to-r from-[#0F766E] to-[#14B8A6] text-white shadow-sm ring-1 ring-white/20'
                      : 'bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white'
                  )}
                >
                  {r === 'SUPER_ADMIN' ? 'Admin' : r === 'MANAGER' ? 'Manager' : 'Tenant'}
                </button>
              ))}
            </div>
          </div>
          <button
            onClick={() => {
              resetDemoData()
              toast.success('Demo dataset restored to initial state.')
            }}
            className="group flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] py-2 text-[11px] font-semibold text-slate-200 hover:bg-white/15 hover:text-white transition-all"
          >
            <RotateCcw className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-rotate-180" /> Reset Demo Data
          </button>
        </div>
      )}
    </div>
  )

  return (
    <div className="min-h-screen bg-transparent text-[#11181C] dark:text-slate-100 flex">
      {/* Desktop Floating Dock Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 96 : 284 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="hidden lg:block fixed inset-y-0 left-0 z-30 p-3"
      >
        {sidebarContent}
      </motion.aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-[#0C1214]/65 backdrop-blur-md"
            />
            <motion.aside
              initial={{ x: -290 }}
              animate={{ x: 0 }}
              exit={{ x: -290 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              className="relative z-10 w-[280px] max-w-[85vw] h-full shadow-2xl"
            >
              {sidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Workspace */}
      <div
        className={cn(
          'flex-1 flex flex-col min-w-0 transition-all duration-200',
          collapsed ? 'lg:pl-[96px]' : 'lg:pl-[284px]'
        )}
      >
        {/* Floating Glassmorphic Command Topbar */}
        <header className="sticky top-0 lg:top-3 z-20 mx-0 lg:mx-6 mt-0 lg:mt-3 flex h-16 items-center justify-between gap-4 glass-surface border-x-0 border-t-0 lg:border px-4 sm:px-6 lg:rounded-2xl no-print">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl glass-input text-[#0C1214] dark:text-white"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Command Search */}
            <div className="relative w-full max-w-md hidden sm:block">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C6B73] dark:text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to any module or screen..."
                className="glass-input w-full rounded-xl pl-10 pr-14 py-2 text-sm text-[#11181C] dark:text-slate-100 placeholder:text-[#5C6B73] dark:placeholder:text-slate-400"
              />
              <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-0.5 rounded-md border border-white/60 dark:border-white/15 bg-white/70 dark:bg-white/10 backdrop-blur-sm px-1.5 py-0.5 text-[10px] font-bold text-[#5C6B73] dark:text-slate-300">
                <Command className="h-2.5 w-2.5" /> K
              </span>
              {searchFocused && searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-12 z-40 rounded-2xl glass-modal p-1.5">
                  {searchResults.map((res) => (
                    <button
                      key={res.to}
                      onMouseDown={() => {
                        triggerNavMotion(res.to)
                        navigate(res.to)
                        setSearchQuery('')
                      }}
                      className={cn(
                        'flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm hover:bg-[#0F766E]/10 dark:hover:bg-teal-400/15 transition-colors',
                        flashingKey === res.to && 'nav-flash-sweep'
                      )}
                    >
                      <span className="font-semibold text-[#11181C] dark:text-white">{res.label}</span>
                      {res.group && <span className="text-xs text-[#0F766E] dark:text-teal-300 font-medium">{res.group}</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Live Role Pill */}
            <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-[#14B8A6]/30 bg-[#F0FDFA]/75 dark:bg-teal-950/50 backdrop-blur-md px-3 py-1 text-xs font-bold text-[#0F766E] dark:text-teal-300 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-[#14B8A6] animate-pulse" />
              {roleMeta.label}
            </span>

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="group inline-flex h-9 w-9 items-center justify-center rounded-xl glass-input text-[#5C6B73] dark:text-slate-300 hover:border-[#0F766E]/60 hover:text-[#0F766E] dark:hover:text-teal-300 transition-all"
            >
              {theme === 'light' ? (
                <Moon className="h-4 w-4 icon-hover-pop" />
              ) : (
                <Sun className="h-4 w-4 icon-hover-pop text-amber-400" />
              )}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((o) => !o)
                  setProfileOpen(false)
                }}
                aria-label="Notifications"
                className="group relative inline-flex h-9 w-9 items-center justify-center rounded-xl glass-input text-[#5C6B73] dark:text-slate-300 hover:border-[#0F766E]/60 hover:text-[#0F766E] dark:hover:text-teal-300 transition-all"
              >
                <Bell className="h-4 w-4 icon-hover-pop" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-extrabold text-white ring-2 ring-white/80 dark:ring-[#11191C]">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.97 }}
                    className="absolute right-0 mt-2.5 w-80 sm:w-96 rounded-2xl glass-modal z-50 overflow-hidden"
                  >
                    <div className="flex items-center justify-between border-b border-white/40 dark:border-white/10 px-4 py-3.5">
                      <span className="text-sm font-bold">Notifications ({unreadCount})</span>
                      <button
                        onClick={() => markAllNotificationsRead(role)}
                        className="text-xs font-bold text-[#0F766E] dark:text-teal-300 hover:underline"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-white/30 dark:divide-white/10">
                      {roleNotifications.slice(0, 6).map((n) => (
                        <button
                          key={n.id}
                          onClick={() => {
                            markNotificationRead(n.id)
                            if (n.link) {
                              triggerNavMotion(n.link)
                              navigate(n.link)
                            }
                            setNotifOpen(false)
                          }}
                          className={cn(
                            'w-full text-left px-4 py-3 hover:bg-white/50 dark:hover:bg-white/[0.06] transition-colors',
                            !n.read && 'bg-[#F0FDFA]/60 dark:bg-teal-950/30'
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-bold text-[#11181C] dark:text-white">{n.title}</p>
                            {!n.read && <span className="h-2 w-2 rounded-full bg-[#0F766E] mt-1 shrink-0" />}
                          </div>
                          <p className="mt-0.5 text-xs text-[#5C6B73] dark:text-slate-300 line-clamp-2">{n.message}</p>
                          <p className="mt-1 text-[10px] text-stone-400">{formatDateTime(n.createdAt)}</p>
                        </button>
                      ))}
                      {roleNotifications.length === 0 && (
                        <p className="px-4 py-8 text-center text-xs text-[#5C6B73] dark:text-slate-400">All caught up!</p>
                      )}
                    </div>
                    <div className="border-t border-white/40 dark:border-white/10 px-4 py-2.5 text-center">
                      <Link
                        to={`/${role === 'SUPER_ADMIN' ? 'admin' : role.toLowerCase()}/notifications`}
                        onClick={() => triggerNavMotion('notifications')}
                        className="text-xs font-bold text-[#0F766E] dark:text-teal-300 hover:underline"
                      >
                        View all notifications
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* User Profile Pill */}
            <div className="relative">
              <button
                onClick={() => {
                  setProfileOpen((o) => !o)
                  setNotifOpen(false)
                }}
                className="group flex items-center gap-2.5 rounded-xl glass-input px-2.5 py-1.5 hover:border-[#0F766E]/60 transition-all"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#0C1214] to-[#0F766E] text-xs font-extrabold text-white transition-transform group-hover:scale-105">
                  {currentUser?.avatarInitials ?? 'PM'}
                </div>
                <div className="hidden md:block text-left leading-tight">
                  <p className="text-xs font-bold text-[#11181C] dark:text-white max-w-[130px] truncate">
                    {currentUser?.name}
                  </p>
                  <p className="text-[10px] font-medium text-[#5C6B73] dark:text-slate-400">{roleMeta.label}</p>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-[#5C6B73] dark:text-slate-400 hidden md:block" />
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.97 }}
                    className="absolute right-0 mt-2.5 w-56 rounded-2xl glass-modal p-1.5 z-50"
                  >
                    <div className="border-b border-white/40 dark:border-white/10 px-3 py-2.5 mb-1">
                      <p className="text-xs font-bold text-[#11181C] dark:text-white truncate">
                        {currentUser?.name}
                      </p>
                      <p className="text-[11px] text-[#5C6B73] dark:text-slate-400 truncate">{currentUser?.email}</p>
                    </div>
                    <Link
                      to={`/${role === 'SUPER_ADMIN' ? 'admin' : role.toLowerCase()}/profile`}
                      onClick={() => triggerNavMotion('profile')}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#11181C] dark:text-slate-200 hover:bg-white/50 dark:hover:bg-white/[0.08] transition-colors"
                    >
                      <UserCircle className="h-4 w-4 text-[#0F766E] dark:text-teal-300" /> Profile Settings
                    </Link>
                    <Link
                      to="/"
                      onClick={() => triggerNavMotion('/')}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#11181C] dark:text-slate-200 hover:bg-white/50 dark:hover:bg-white/[0.08] transition-colors"
                    >
                      <Building2 className="h-4 w-4 text-[#0F766E] dark:text-teal-300" /> Public Website
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#DC2626] dark:text-rose-400 hover:bg-rose-500/10 transition-colors"
                    >
                      <LogOut className="h-4 w-4" /> Sign Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Main Workspace Container */}
        <main
          key={contentSweepId}
          className={cn(
            'flex-1 p-4 sm:p-6 lg:px-8 lg:py-7 pb-24 lg:pb-7 max-w-[1600px] w-full mx-auto',
            contentSweepId > 0 && 'page-flash-sweep'
          )}
        >
          <Outlet />
        </main>
      </div>

      {/* Mobile Floating Glass Dock */}
      <nav
        aria-label="Quick navigation dock"
        className="lg:hidden fixed bottom-3 inset-x-3 z-30 mx-auto max-w-md rounded-2xl glass-dock px-2 py-1.5 flex items-center justify-around gap-1 no-print"
      >
        {dockItems.map((dockItem) => {
          const DockIcon = dockItem.icon
          const dockKey = `dock:${dockItem.to}`
          return (
            <NavLink
              key={dockItem.to}
              to={dockItem.to}
              onClick={() => triggerNavMotion(dockKey)}
              className={({ isActive }) =>
                cn(
                  'relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-[10px] font-bold transition-all duration-200 active:scale-95',
                  flashingKey === dockKey && 'nav-flash-sweep',
                  isActive
                    ? 'bg-gradient-to-r from-[#0F766E] to-[#14B8A6] text-white shadow-sm ring-1 ring-white/25'
                    : 'text-[#5C6B73] dark:text-slate-300 hover:bg-white/40 dark:hover:bg-white/10'
                )
              }
            >
              <DockIcon className="h-4 w-4" />
              <span className="truncate max-w-[64px]">{dockItem.label}</span>
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}
