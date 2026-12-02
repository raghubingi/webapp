import * as React from 'react'
import { ShieldCheck, RotateCcw, Lock, Eye, EyeOff, UserCheck, Users } from 'lucide-react'
import { AnimatedPage } from '@/components/common/AnimatedPage'
import { PageHeader } from '@/components/common/PageHeader'
import { SectionCard, StatCard } from '@/components/cards/StatCard'
import { Button } from '@/components/common/Button'
import {
  DEFAULT_ROLE_PERMISSIONS,
  LOCKED_PERMISSION_PATHS,
  ROLE_NAV_CONFIG,
  type ManagedRole,
} from '@/components/layout/navConfig'
import { useAppStore } from '@/store/useAppStore'
import { useAuthStore } from '@/store/useAuthStore'
import { adminApi } from '@/services/api/adminApi'
import { cn } from '@/utils/cn'
import { toast } from 'sonner'

export function AdminPermissionsPage() {
  const { rolePermissions, toggleRolePermission, setRoleGroupPermissions, resetRolePermissions } = useAppStore()
  const accessToken = useAuthStore((s) => s.accessToken)
  const [selectedRole, setSelectedRole] = React.useState<ManagedRole>('MANAGER')

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    adminApi
      .getRolePermissions()
      .then((remotePerms) => {
        if (active) useAppStore.setState({ rolePermissions: remotePerms })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])

  const persistRolePermissions = async (role: ManagedRole, nextPerms: Record<string, boolean>) => {
    if (!accessToken) return
    try {
      const serverPerms = await adminApi.updateRolePermissions(role, nextPerms)
      useAppStore.setState({ rolePermissions: serverPerms })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to sync permissions to SQL Server.')
    }
  }

  const navGroups = ROLE_NAV_CONFIG[selectedRole]
  const currentPerms = rolePermissions[selectedRole] ?? {}

  const allRoutes = React.useMemo(() => {
    const paths: string[] = []
    navGroups.forEach((item) => {
      if (item.to) paths.push(item.to)
      item.children?.forEach((c) => paths.push(c.to))
    })
    return paths
  }, [navGroups])

  const enabledCount = allRoutes.filter((p) => LOCKED_PERMISSION_PATHS.has(p) || currentPerms[p] !== false).length
  const hiddenCount = allRoutes.length - enabledCount

  const handleToggle = (path: string, label: string) => {
    if (LOCKED_PERMISSION_PATHS.has(path)) {
      toast.info(`${label} is a core route and always enabled.`)
      return
    }
    const wasEnabled = currentPerms[path] !== false
    toggleRolePermission(selectedRole, path)
    const updatedPerms = useAppStore.getState().rolePermissions[selectedRole] ?? {}
    toast.success(`${label} ${wasEnabled ? 'hidden from' : 'enabled for'} ${selectedRole === 'MANAGER' ? 'Managers' : 'Tenants'}`)
    void persistRolePermissions(selectedRole, updatedPerms)
  }

  return (
    <AnimatedPage>
      <PageHeader
        title="Role Feature & Menu Permissions"
        description="Control which menus and features Property Managers and Tenants can see and access in their portals."
        breadcrumbs={[{ label: 'Super Admin', to: '/admin/dashboard' }, { label: 'Role Permissions' }]}
        actions={
          <Button
            variant="outline"
            onClick={() => {
              resetRolePermissions(selectedRole)
              const updatedPerms =
                useAppStore.getState().rolePermissions[selectedRole] ?? {
                  ...DEFAULT_ROLE_PERMISSIONS[selectedRole],
                }
              toast.success(`Reset ${selectedRole === 'MANAGER' ? 'Manager' : 'Tenant'} permissions to all enabled`)
              void persistRolePermissions(selectedRole, updatedPerms)
            }}
          >
            <RotateCcw className="h-4 w-4" /> Enable All Defaults
          </Button>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        {([
          { role: 'MANAGER' as const, label: 'Property Manager Menus', icon: UserCheck },
          { role: 'CUSTOMER' as const, label: 'Tenant (Customer) Menus', icon: Users },
        ]).map((tab) => {
          const Icon = tab.icon
          const active = selectedRole === tab.role
          return (
            <button
              key={tab.role}
              onClick={() => setSelectedRole(tab.role)}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold border transition-all',
                active
                  ? 'bg-[#0C1214] dark:bg-[#0F766E] text-white border-[#0C1214] dark:border-teal-500/40 shadow-card'
                  : 'bg-white/60 dark:bg-obsidian-900/50 backdrop-blur-md text-[#5C6B73] dark:text-slate-300 border-white/40 dark:border-white/10 hover:bg-white/80 dark:hover:bg-white/10'
              )}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          )
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard
          title="Total Menus / Features"
          value={allRoutes.length}
          subtitle={selectedRole === 'MANAGER' ? 'Manager Portal' : 'Tenant Portal'}
          icon={<ShieldCheck className="h-5 w-5" />}
          accent="navy"
        />
        <StatCard
          title="Visible & Accessible"
          value={enabledCount}
          subtitle="Shown in sidebar & dock"
          icon={<Eye className="h-5 w-5" />}
          accent="green"
        />
        <StatCard
          title="Restricted / Hidden"
          value={hiddenCount}
          subtitle="Hidden from role navigation"
          icon={<EyeOff className="h-5 w-5" />}
          accent={hiddenCount > 0 ? 'amber' : 'blue'}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {navGroups.map((group) => {
          const Icon = group.icon
          const entries = group.to
            ? [{ label: group.label, to: group.to }]
            : group.children ?? []

          const unlockablePaths = entries.map((e) => e.to).filter((p) => !LOCKED_PERMISSION_PATHS.has(p))
          const allGroupEnabled = entries.every((e) => LOCKED_PERMISSION_PATHS.has(e.to) || currentPerms[e.to] !== false)

          return (
            <SectionCard
              key={group.label}
              title={group.label}
              description={group.children ? `${entries.length} sub-features in this module` : 'Top-level portal feature'}
              action={
                unlockablePaths.length > 1 ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setRoleGroupPermissions(selectedRole, unlockablePaths, !allGroupEnabled)
                      const updatedPerms = useAppStore.getState().rolePermissions[selectedRole] ?? {}
                      toast.success(`${group.label} ${!allGroupEnabled ? 'enabled' : 'hidden'}`)
                      void persistRolePermissions(selectedRole, updatedPerms)
                    }}
                  >
                    {allGroupEnabled ? 'Hide Group' : 'Enable Group'}
                  </Button>
                ) : null
              }
            >
              <div className="space-y-2.5">
                {entries.map((entry) => {
                  const locked = LOCKED_PERMISSION_PATHS.has(entry.to)
                  const enabled = locked || currentPerms[entry.to] !== false
                  return (
                    <label
                      key={entry.to}
                      onClick={(e) => {
                        if (locked) {
                          e.preventDefault()
                          toast.info(`${entry.label} is required and cannot be disabled.`)
                        }
                      }}
                      className={cn(
                        'flex items-center justify-between gap-3 rounded-xl border p-3 transition-all',
                        locked
                          ? 'bg-white/40 dark:bg-white/5 border-white/30 dark:border-white/10 opacity-80 cursor-not-allowed'
                          : enabled
                            ? 'bg-[#F0FDFA]/70 dark:bg-teal-950/30 border-[#CCFBF1]/70 dark:border-teal-800/40 cursor-pointer hover:border-[#0F766E]/50'
                            : 'bg-white/40 dark:bg-white/5 border-white/30 dark:border-white/10 opacity-70 cursor-pointer hover:opacity-100'
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={cn(
                            'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                            enabled
                              ? 'bg-[#0F766E]/15 text-[#0F766E] dark:text-teal-300'
                              : 'bg-slate-200/70 dark:bg-white/10 text-[#5C6B73]'
                          )}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate flex items-center gap-1.5">
                            {entry.label}
                            {locked && <Lock className="h-3 w-3 text-[#5C6B73]" />}
                          </p>
                          <p className="text-[11px] font-mono text-[#5C6B73] truncate">{entry.to}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={cn(
                            'text-[11px] font-bold',
                            enabled ? 'text-[#0F766E] dark:text-teal-300' : 'text-[#5C6B73]'
                          )}
                        >
                          {locked ? 'Always On' : enabled ? 'Allowed' : 'Hidden'}
                        </span>
                        <input
                          type="checkbox"
                          checked={enabled}
                          disabled={locked}
                          onChange={() => handleToggle(entry.to, entry.label)}
                          className="h-4 w-4 accent-[#0F766E] cursor-pointer disabled:cursor-not-allowed"
                        />
                      </div>
                    </label>
                  )
                })}
              </div>
            </SectionCard>
          )
        })}
      </div>
    </AnimatedPage>
  )
}
