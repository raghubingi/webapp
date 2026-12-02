import * as React from 'react'
import { Plus, Edit2, RefreshCw, CheckCircle2 } from 'lucide-react'
import { AnimatedPage } from '@/components/common/AnimatedPage'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/common/Button'
import { StatusBadge } from '@/components/common/StatusBadge'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { Modal } from '@/components/modals/Modal'
import { FormField, Input } from '@/components/common/Input'
import { useAppStore } from '@/store/useAppStore'
import { useAuthStore } from '@/store/useAuthStore'
import { adminApi } from '@/services/api/adminApi'
import type { PropertySubscription, SubscriptionPlan } from '@/types'
import { formatCurrency, formatDate } from '@/utils/formatters'
import { cn } from '@/utils/cn'
import { toast } from 'sonner'

export function AdminSubscriptionPlansPage() {
  const { plans, addPlan, updatePlan } = useAppStore()
  const accessToken = useAuthStore((s) => s.accessToken)
  const [open, setOpen] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [editing, setEditing] = React.useState<SubscriptionPlan | null>(null)
  const [form, setForm] = React.useState({
    name: '',
    code: '',
    priceMonthly: 4999,
    priceYearly: 49990,
    maxProperties: 5,
    maxUnits: 250,
    maxManagers: 5,
    featuresText: '',
  })

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    adminApi
      .getPlans()
      .then((remotePlans) => {
        if (active) useAppStore.setState({ plans: remotePlans })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])

  const openAdd = () => {
    setEditing(null)
    setForm({
      name: '',
      code: 'CUS-M',
      priceMonthly: 4999,
      priceYearly: 49990,
      maxProperties: 5,
      maxUnits: 250,
      maxManagers: 5,
      featuresText: 'Multi-property dashboard\nRent automation\nTenant portal',
    })
    setOpen(true)
  }

  const openEdit = (p: SubscriptionPlan) => {
    setEditing(p)
    setForm({
      name: p.name,
      code: p.code,
      priceMonthly: p.priceMonthly,
      priceYearly: p.priceYearly,
      maxProperties: p.maxProperties,
      maxUnits: p.maxUnits,
      maxManagers: p.maxManagers,
      featuresText: p.features.join('\n'),
    })
    setOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) return toast.error('Plan name is required.')
    const features = form.featuresText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
    const payload = {
      name: form.name,
      code: form.code,
      priceMonthly: form.priceMonthly,
      priceYearly: form.priceYearly,
      maxProperties: form.maxProperties,
      maxUnits: form.maxUnits,
      maxManagers: form.maxManagers,
      features,
    }

    if (accessToken) {
      setSaving(true)
      try {
        if (editing) {
          const updated = await adminApi.updatePlan(editing.id, payload)
          useAppStore.setState((s) => ({
            plans: s.plans.map((p) => (p.id === editing.id ? updated : p)),
          }))
          toast.success(`Updated plan "${form.name}"`)
        } else {
          const created = await adminApi.createPlan({ ...payload, status: 'Active' })
          useAppStore.setState((s) => ({ plans: [...s.plans, created] }))
          toast.success(`Created subscription plan "${form.name}"`)
        }
        setOpen(false)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to save subscription plan.')
      } finally {
        setSaving(false)
      }
      return
    }

    if (editing) {
      updatePlan(editing.id, payload)
      toast.success(`Updated plan "${form.name}"`)
    } else {
      addPlan({
        ...payload,
        status: 'Active',
      })
      toast.success(`Created subscription plan "${form.name}"`)
    }
    setOpen(false)
  }

  return (
    <AnimatedPage>
      <PageHeader
        title="Subscription Plans"
        description="Configure SaaS pricing tiers, property/unit quotas, and included capabilities."
        breadcrumbs={[{ label: 'Super Admin', to: '/admin/dashboard' }, { label: 'Subscription Plans' }]}
        actions={
          <Button variant="primary" onClick={openAdd}>
            <Plus className="h-4 w-4" /> Create Plan
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className="rounded-xl border border-white/40 dark:border-white/10 bg-white/65 dark:bg-obsidian-900/55 backdrop-blur-xl p-6 shadow-card flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-[#0C1214] dark:text-white">{plan.name}</h3>
                <StatusBadge status={plan.status} />
              </div>
              <p className="mt-3 text-2xl font-extrabold text-[#0C1214] dark:text-blue-300">
                {formatCurrency(plan.priceMonthly)}
                <span className="text-xs font-normal text-[#5C6B73]"> / mo</span>
              </p>
              <p className="text-xs text-[#5C6B73]">Annual: {formatCurrency(plan.priceYearly)} / yr</p>

              <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-white/50 dark:bg-white/5 border border-white/40 dark:border-white/10 backdrop-blur-md p-3 text-center text-xs">
                <div><p className="font-bold">{plan.maxProperties}</p><p className="text-[10px] text-[#5C6B73]">Properties</p></div>
                <div><p className="font-bold">{plan.maxUnits}</p><p className="text-[10px] text-[#5C6B73]">Units</p></div>
                <div><p className="font-bold">{plan.maxManagers}</p><p className="text-[10px] text-[#5C6B73]">Managers</p></div>
              </div>

              <ul className="mt-4 space-y-2">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-xs text-[#5C6B73]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A] shrink-0 mt-0.5" /> {f}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 pt-4 border-t border-[#E5E3DC] dark:border-slate-800 flex justify-end">
              <Button size="sm" variant="outline" onClick={() => openEdit(plan)}>
                <Edit2 className="h-3.5 w-3.5" /> Edit Plan
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit Subscription Plan' : 'Create Subscription Plan'}
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>Cancel</Button>
            <Button variant="primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save Plan'}</Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Plan Name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></FormField>
            <FormField label="Plan Code"><Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Monthly Price (INR)"><Input type="number" value={form.priceMonthly} onChange={(e) => setForm({ ...form, priceMonthly: Number(e.target.value) })} /></FormField>
            <FormField label="Yearly Price (INR)"><Input type="number" value={form.priceYearly} onChange={(e) => setForm({ ...form, priceYearly: Number(e.target.value) })} /></FormField>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <FormField label="Max Properties"><Input type="number" value={form.maxProperties} onChange={(e) => setForm({ ...form, maxProperties: Number(e.target.value) })} /></FormField>
            <FormField label="Max Units"><Input type="number" value={form.maxUnits} onChange={(e) => setForm({ ...form, maxUnits: Number(e.target.value) })} /></FormField>
            <FormField label="Max Managers"><Input type="number" value={form.maxManagers} onChange={(e) => setForm({ ...form, maxManagers: Number(e.target.value) })} /></FormField>
          </div>
          <FormField label="Included Features (one per line)">
            <textarea
              className="w-full rounded-lg border border-white/40 dark:border-white/15 bg-white/60 dark:bg-obsidian-800/60 backdrop-blur-md p-2.5 text-sm min-h-[90px]"
              value={form.featuresText}
              onChange={(e) => setForm({ ...form, featuresText: e.target.value })}
            />
          </FormField>
        </form>
      </Modal>
    </AnimatedPage>
  )
}

export function AdminSubscriptionsPage() {
  const { subscriptions, properties, plans, renewSubscription } = useAppStore()
  const accessToken = useAuthStore((s) => s.accessToken)
  const [tab, setTab] = React.useState<'ALL' | 'Active' | 'Expiring Soon'>('ALL')
  const [renewingId, setRenewingId] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    Promise.all([adminApi.getSubscriptions(), adminApi.getPlans(), adminApi.getProperties()])
      .then(([remoteSubs, remotePlans, remoteProps]) => {
        if (active) {
          useAppStore.setState({
            subscriptions: remoteSubs,
            plans: remotePlans,
            properties: remoteProps,
          })
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])

  const filtered = React.useMemo(
    () => (tab === 'ALL' ? subscriptions : subscriptions.filter((s) => s.status === tab)),
    [subscriptions, tab]
  )

  const columns: Column<PropertySubscription>[] = [
    {
      key: 'property',
      header: 'Property',
      render: (s) => {
        const p = properties.find((x) => x.id === s.propertyId)
        return (
          <div>
            <p className="font-semibold">{p?.name ?? s.propertyId}</p>
            <p className="text-xs text-[#5C6B73]">{p?.ownerName}</p>
          </div>
        )
      },
    },
    {
      key: 'plan',
      header: 'Plan',
      render: (s) => {
        const pl = plans.find((x) => x.id === s.planId)
        return (
          <div>
            <p className="font-semibold text-[#0C1214] dark:text-blue-300">{pl?.name ?? s.planId}</p>
            <p className="text-xs text-[#5C6B73]">{s.billingCycle} Billing</p>
          </div>
        )
      },
    },
    { key: 'amount', header: 'Amount', render: (s) => <span className="font-semibold">{formatCurrency(s.amount)}</span> },
    {
      key: 'validity',
      header: 'Validity Period',
      render: (s) => <span className="text-xs text-[#5C6B73]">{formatDate(s.startDate)} → {formatDate(s.endDate)}</span>,
    },
    { key: 'status', header: 'Status', render: (s) => <StatusBadge status={s.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (s) => (
        <Button
          size="sm"
          variant="subtle"
          disabled={renewingId === s.id}
          onClick={async () => {
            if (accessToken) {
              setRenewingId(s.id)
              try {
                const renewed = await adminApi.renewSubscription(s.id, s.billingCycle)
                useAppStore.setState((st) => ({
                  subscriptions: st.subscriptions.map((item) => (item.id === s.id ? renewed : item)),
                }))
                toast.success('Subscription renewed & persisted to SQL Server.')
              } catch (err) {
                toast.error(err instanceof Error ? err.message : 'Failed to renew subscription.')
              } finally {
                setRenewingId(null)
              }
              return
            }
            renewSubscription(s.id)
            toast.success('Subscription renewed for 1 year & demo payment recorded.')
          }}
        >
          <RefreshCw className={cn('h-3.5 w-3.5', renewingId === s.id && 'animate-spin')} /> Renew
        </Button>
      ),
    },
  ]

  return (
    <AnimatedPage>
      <PageHeader
        title="Subscription Management"
        description="Monitor active property subscriptions, upcoming renewals, and expiring plans."
        breadcrumbs={[{ label: 'Super Admin', to: '/admin/dashboard' }, { label: 'Subscriptions' }]}
      />

      <div className="mb-4 flex gap-2">
        {(['ALL', 'Active', 'Expiring Soon'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              'rounded-lg px-3.5 py-1.5 text-xs font-semibold border transition-colors',
              tab === t
                ? 'bg-[#0C1214] dark:bg-[#0F766E] text-white border-[#0C1214] dark:border-teal-500/40'
                : 'bg-white/60 dark:bg-obsidian-900/50 backdrop-blur-md text-[#5C6B73] dark:text-slate-300 border-white/40 dark:border-white/10 hover:bg-white/80 dark:hover:bg-white/10'
            )}
          >
            {t === 'ALL' ? 'All Subscriptions' : t}
          </button>
        ))}
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        keyExtractor={(s) => s.id}
        searchPlaceholder="Search by property or owner..."
        searchFilter={(s, q) => {
          const p = properties.find((x) => x.id === s.propertyId)
          return (p?.name.toLowerCase().includes(q) || p?.ownerName.toLowerCase().includes(q)) ?? false
        }}
      />
    </AnimatedPage>
  )
}
