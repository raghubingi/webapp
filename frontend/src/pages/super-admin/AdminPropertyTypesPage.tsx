import * as React from 'react'
import { Layers, CheckCircle2, XCircle } from 'lucide-react'
import { AnimatedPage } from '@/components/common/AnimatedPage'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/common/Button'
import { StatusBadge } from '@/components/common/StatusBadge'
import { useAppStore } from '@/store/useAppStore'
import { useAuthStore } from '@/store/useAuthStore'
import { adminApi } from '@/services/api/adminApi'
import { ApiError } from '@/services/api/client'
import type { PropertyTypeDefinition } from '@/types'
import { toast } from 'sonner'

export function AdminPropertyTypesPage() {
  const { propertyTypes, properties, togglePropertyType } = useAppStore()

  React.useEffect(() => {
    const token = useAuthStore.getState().accessToken
    if (!token) return
    let active = true
    Promise.allSettled([adminApi.getPropertyTypes(), adminApi.getProperties()]).then(([typesRes, propsRes]) => {
      if (!active) return
      useAppStore.setState((state) => ({
        propertyTypes: typesRes.status === 'fulfilled' ? typesRes.value : state.propertyTypes,
        properties: propsRes.status === 'fulfilled' ? propsRes.value : state.properties,
      }))
    })
    return () => {
      active = false
    }
  }, [])

  const handleToggle = async (pt: PropertyTypeDefinition) => {
    const token = useAuthStore.getState().accessToken
    if (token) {
      try {
        const updated = await adminApi.togglePropertyType(pt.code)
        useAppStore.setState((state) => ({
          propertyTypes: state.propertyTypes.map((item) => (item.code === pt.code ? updated : item)),
        }))
        toast.success(`${updated.name} ${updated.enabled ? 'enabled' : 'disabled'}`)
        return
      } catch (err) {
        if (err instanceof ApiError) {
          toast.error(err.message)
          return
        }
      }
    }
    togglePropertyType(pt.code)
    toast.success(`${pt.name} ${pt.enabled ? 'disabled' : 'enabled'}`)
  }

  return (
    <AnimatedPage>
      <PageHeader
        title="Property Type Management"
        description="Configure the 7 dynamic property verticals, structural hierarchies, and enabled operational modules."
        breadcrumbs={[{ label: 'Super Admin', to: '/admin/dashboard' }, { label: 'Property Types' }]}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {propertyTypes.map((pt) => {
          const count = properties.filter((p) => p.type === pt.code).length
          return (
            <div
              key={pt.code}
              className="rounded-xl border border-white/40 dark:border-white/10 bg-white/65 dark:bg-obsidian-900/55 backdrop-blur-xl p-5 shadow-card flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F0FDFA]/80 dark:bg-teal-950/60 text-[#0F766E] dark:text-teal-300">
                      <Layers className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-[#0C1214] dark:text-white">{pt.name}</h3>
                      <p className="text-xs text-[#5C6B73]">{count} registered properties</p>
                    </div>
                  </div>
                  <StatusBadge status={pt.enabled ? 'Active' : 'Inactive'} />
                </div>

                <p className="text-xs text-[#5C6B73] leading-relaxed">{pt.description}</p>

                <div className="rounded-lg bg-white/50 dark:bg-white/5 border border-white/40 dark:border-white/10 backdrop-blur-md p-3 space-y-2 text-xs">
                  <p className="font-semibold text-[#0C1214] dark:text-blue-300">
                    Hierarchy: {pt.hierarchy.join(' → ')}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] text-[#5C6B73]">
                    <span className="flex items-center gap-1">
                      {pt.supportsBeds ? <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" /> : <XCircle className="h-3.5 w-3.5 text-slate-400" />}
                      Bed Allocation
                    </span>
                    <span className="flex items-center gap-1">
                      {pt.supportsLeaseDetails ? <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" /> : <XCircle className="h-3.5 w-3.5 text-slate-400" />}
                      Lease Terms
                    </span>
                    <span className="flex items-center gap-1">
                      {pt.supportsMaintenanceCharges ? <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" /> : <XCircle className="h-3.5 w-3.5 text-slate-400" />}
                      CAM Charges
                    </span>
                    <span className="flex items-center gap-1">
                      {pt.supportsSharedFacilities ? <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" /> : <XCircle className="h-3.5 w-3.5 text-slate-400" />}
                      Shared Facilities
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-[#E5E3DC] dark:border-slate-800 flex items-center justify-between">
                <span className="text-[11px] font-mono text-[#5C6B73]">CODE: {pt.code}</span>
                <Button
                  size="sm"
                  variant={pt.enabled ? 'outline' : 'primary'}
                  onClick={() => void handleToggle(pt)}
                >
                  {pt.enabled ? 'Disable' : 'Enable'}
                </Button>
              </div>
            </div>
          )
        })}
      </div>
    </AnimatedPage>
  )
}
