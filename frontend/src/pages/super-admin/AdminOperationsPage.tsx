import * as React from 'react'
import { Download, Save, Eye } from 'lucide-react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
import { AnimatedPage } from '@/components/common/AnimatedPage'
import { PageHeader } from '@/components/common/PageHeader'
import { SectionCard } from '@/components/cards/StatCard'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/common/Button'
import { FormField, Input, Select, Textarea } from '@/components/common/Input'
import { Modal } from '@/components/modals/Modal'
import { useAppStore } from '@/store/useAppStore'
import { useAuthStore } from '@/store/useAuthStore'
import { adminApi } from '@/services/api/adminApi'
import type { AuditLog, Complaint, ComplaintStatus, PriorityLevel } from '@/types'
import { exportToCsv, formatCurrency, formatDateTime } from '@/utils/formatters'
import { cn } from '@/utils/cn'
import { toast } from 'sonner'

export function AdminComplaintsPage() {
  const { complaints, properties, customers, updateComplaint } = useAppStore()
  const { currentUser, accessToken } = useAuthStore()
  const [selected, setSelected] = React.useState<Complaint | null>(null)
  const [status, setStatus] = React.useState<ComplaintStatus>('In Progress')
  const [priority, setPriority] = React.useState<PriorityLevel>('Medium')
  const [note, setNote] = React.useState('')
  const [saving, setSaving] = React.useState(false)

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    Promise.all([adminApi.getComplaints(), adminApi.getProperties(), adminApi.getCustomers()])
      .then(([remoteComplaints, remoteProps, remoteCustomers]) => {
        if (active) {
          useAppStore.setState({
            complaints: remoteComplaints,
            properties: remoteProps,
            customers: remoteCustomers,
          })
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])

  const openModal = (c: Complaint) => {
    setSelected(c)
    setStatus(c.status)
    setPriority(c.priority)
    setNote('')
  }

  const columns: Column<Complaint>[] = [
    {
      key: 'num',
      header: 'Complaint',
      render: (c) => (
        <div>
          <p className="font-semibold">{c.subject}</p>
          <p className="text-xs text-[#5C6B73]">{c.complaintNumber} • {c.category}</p>
        </div>
      ),
    },
    {
      key: 'prop',
      header: 'Property & Resident',
      render: (c) => {
        const p = properties.find((x) => x.id === c.propertyId)
        const cust = customers.find((x) => x.id === c.customerId)
        return (
          <div>
            <p className="text-xs font-semibold">{p?.name ?? c.propertyId}</p>
            <p className="text-[11px] text-[#5C6B73]">{cust?.fullName ?? c.customerId}</p>
          </div>
        )
      },
    },
    { key: 'priority', header: 'Priority', render: (c) => <StatusBadge status={c.priority} /> },
    { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
    { key: 'updated', header: 'Updated', render: (c) => <span className="text-xs text-[#5C6B73]">{formatDateTime(c.updatedAt)}</span> },
    {
      key: 'actions',
      header: 'Action',
      render: (c) => (
        <Button size="sm" variant="outline" onClick={() => openModal(c)}>
          <Eye className="h-3.5 w-3.5" /> Inspect
        </Button>
      ),
    },
  ]

  return (
    <AnimatedPage>
      <PageHeader
        title="Global Complaints Management"
        description="Monitor escalated complaints across all properties and oversee resolution SLAs."
        breadcrumbs={[{ label: 'Super Admin', to: '/admin/dashboard' }, { label: 'Complaints' }]}
      />

      <DataTable
        data={complaints}
        columns={columns}
        keyExtractor={(c) => c.id}
        searchPlaceholder="Search complaints..."
        searchFilter={(c, q) => c.subject.toLowerCase().includes(q) || c.complaintNumber.toLowerCase().includes(q)}
      />

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.complaintNumber} — ${selected.subject}` : ''}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setSelected(null)} disabled={saving}>Close</Button>
            <Button
              variant="primary"
              disabled={saving}
              onClick={async () => {
                if (!selected) return
                const payload = {
                  status,
                  priority,
                  note: note || `Admin updated status to ${status}`,
                  actor: currentUser?.name || 'Super Admin',
                }
                if (accessToken) {
                  setSaving(true)
                  try {
                    const updated = await adminApi.updateComplaint(selected.id, payload)
                    useAppStore.setState((s) => ({
                      complaints: s.complaints.map((c) => (c.id === selected.id ? updated : c)),
                    }))
                    toast.success('Complaint updated in SQL Server.')
                    setSelected(null)
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Failed to update complaint.')
                  } finally {
                    setSaving(false)
                  }
                  return
                }
                updateComplaint(selected.id, payload)
                toast.success('Complaint updated — visible immediately to Manager and Customer.')
                setSelected(null)
              }}
            >
              {saving ? 'Updating...' : 'Update Complaint'}
            </Button>
          </>
        }
      >
        {selected && (
          <div className="space-y-4">
            <p className="text-sm text-[#5C6B73] dark:text-slate-300 bg-white/50 dark:bg-white/5 border border-white/40 dark:border-white/10 rounded-lg p-3">{selected.description}</p>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Status">
                <Select value={status} onChange={(e) => setStatus(e.target.value as ComplaintStatus)}>
                  {(['Open', 'Under Review', 'In Progress', 'Resolved', 'Closed'] as ComplaintStatus[]).map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Priority">
                <Select value={priority} onChange={(e) => setPriority(e.target.value as PriorityLevel)}>
                  {(['Low', 'Medium', 'High', 'Urgent'] as PriorityLevel[]).map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </Select>
              </FormField>
            </div>
            <FormField label="Admin Resolution Note">
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add escalation or resolution remark..." />
            </FormField>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#5C6B73] mb-2">Timeline</p>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {selected.history.map((h, i) => (
                  <div key={i} className="rounded-lg border border-[#E5E3DC] p-2.5 text-xs">
                    <div className="flex justify-between font-semibold">
                      <span>{h.actor}</span>
                      <StatusBadge status={h.status} />
                    </div>
                    <p className="text-[#5C6B73] mt-1">{h.note}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{formatDateTime(h.timestamp)}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </AnimatedPage>
  )
}

export function AdminReportsPage() {
  const { properties, managers, customers, subscriptions, transactions } = useAppStore()
  const accessToken = useAuthStore((s) => s.accessToken)
  const [tab, setTab] = React.useState<'Property' | 'Manager' | 'Customer' | 'Revenue' | 'Subscription' | 'Payment'>('Property')

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    Promise.all([
      adminApi.getProperties(),
      adminApi.getManagers(),
      adminApi.getCustomers(),
      adminApi.getSubscriptions(),
      adminApi.getTransactions(),
    ])
      .then(([remoteProps, remoteMgrs, remoteCusts, remoteSubs, remoteTxns]) => {
        if (active) {
          useAppStore.setState({
            properties: remoteProps,
            managers: remoteMgrs,
            customers: remoteCusts,
            subscriptions: remoteSubs,
            transactions: remoteTxns,
          })
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])

  const chartData = properties.map((p) => ({
    name: p.name.split(' ').slice(0, 2).join(' '),
    target: p.monthlyRevenueTarget / 1000,
    units: p.totalUnits,
  }))

  const handleExport = () => {
    if (tab === 'Property') {
      exportToCsv('property_report', properties.map((p) => ({ Name: p.name, Type: p.type, City: p.city, Units: p.totalUnits, Status: p.status })))
    } else if (tab === 'Manager') {
      exportToCsv('manager_report', managers.map((m) => ({ Name: m.name, Email: m.email, City: m.city, Properties: m.assignedPropertyIds.length, Status: m.status })))
    } else if (tab === 'Customer') {
      exportToCsv('customer_report', customers.map((c) => ({ Name: c.fullName, Rent: c.monthlyRent, Outstanding: c.outstandingBalance, Status: c.status })))
    } else {
      exportToCsv(`${tab.toLowerCase()}_report`, transactions.map((t) => ({ Receipt: t.receiptNumber, Payer: t.payerName, Type: t.type, Amount: t.amount, Status: t.status })))
    }
    toast.success(`Exported ${tab} Report CSV`)
  }

  return (
    <AnimatedPage>
      <PageHeader
        title="Reports & Analytics"
        description="Global business intelligence across properties, managers, customers, subscriptions, and revenue."
        breadcrumbs={[{ label: 'Super Admin', to: '/admin/dashboard' }, { label: 'Reports' }]}
        actions={
          <Button variant="primary" onClick={handleExport}>
            <Download className="h-4 w-4" /> Export {tab} CSV
          </Button>
        }
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {(['Property', 'Manager', 'Customer', 'Revenue', 'Subscription', 'Payment'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              'rounded-lg px-3.5 py-2 text-xs font-semibold border transition-colors',
              tab === t
                ? 'bg-[#0C1214] dark:bg-[#0F766E] text-white border-[#0C1214] dark:border-teal-500/40'
                : 'bg-white/60 dark:bg-obsidian-900/50 backdrop-blur-md text-[#5C6B73] dark:text-slate-300 border-white/40 dark:border-white/10 hover:bg-white/80 dark:hover:bg-white/10'
            )}
          >
            {t} Reports
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <SectionCard title={`${tab} Performance Overview`} description="Monthly Revenue Target (₹ Thousands) by Property" className="lg:col-span-8">
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E3DC" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5C6B73' }} />
                <YAxis tick={{ fontSize: 11, fill: '#5C6B73' }} />
                <Tooltip />
                <Bar dataKey="target" name="Target (₹k)" fill="#0F766E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
        <SectionCard title="Key Portfolio Metrics" className="lg:col-span-4">
          <div className="space-y-3 text-sm">
            <div className="flex justify-between py-2 border-b border-[#E5E3DC]"><span className="text-[#5C6B73]">Total Properties</span><span className="font-bold">{properties.length}</span></div>
            <div className="flex justify-between py-2 border-b border-[#E5E3DC]"><span className="text-[#5C6B73]">Active Managers</span><span className="font-bold">{managers.filter((m) => m.status === 'Active').length}</span></div>
            <div className="flex justify-between py-2 border-b border-[#E5E3DC]"><span className="text-[#5C6B73]">Total Customers</span><span className="font-bold">{customers.length}</span></div>
            <div className="flex justify-between py-2 border-b border-[#E5E3DC]"><span className="text-[#5C6B73]">Active Subscriptions</span><span className="font-bold">{subscriptions.length}</span></div>
            <div className="flex justify-between py-2"><span className="text-[#5C6B73]">Settled Revenue</span><span className="font-bold text-[#16A34A]">{formatCurrency(transactions.filter((t) => t.status === 'Paid').reduce((a, b) => a + b.amount, 0))}</span></div>
          </div>
        </SectionCard>
      </div>
    </AnimatedPage>
  )
}

export function AdminAuditLogsPage() {
  const { auditLogs } = useAppStore()
  const accessToken = useAuthStore((s) => s.accessToken)

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    adminApi
      .getAuditLogs()
      .then((remoteLogs) => {
        if (active) useAppStore.setState({ auditLogs: remoteLogs })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])
  const columns: Column<AuditLog>[] = [
    { key: 'time', header: 'Timestamp', render: (l) => <span className="text-xs font-mono text-[#5C6B73]">{formatDateTime(l.timestamp)}</span> },
    { key: 'actor', header: 'Actor', render: (l) => <div><p className="font-semibold text-xs">{l.actorName}</p><p className="text-[10px] text-[#5C6B73]">{l.actorRole}</p></div> },
    { key: 'module', header: 'Module', render: (l) => <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-medium">{l.module}</span> },
    { key: 'action', header: 'Action', render: (l) => <span className="text-xs font-semibold">{l.action}</span> },
    { key: 'target', header: 'Target', render: (l) => <span className="text-xs text-[#5C6B73]">{l.target}</span> },
    { key: 'ip', header: 'IP Address', render: (l) => <span className="text-xs font-mono text-[#5C6B73]">{l.ipAddress}</span> },
  ]

  return (
    <AnimatedPage>
      <PageHeader
        title="Audit Logs"
        description="Immutable activity log tracking administrative, operational, and financial events."
        breadcrumbs={[{ label: 'Super Admin', to: '/admin/dashboard' }, { label: 'Audit Logs' }]}
      />
      <DataTable
        data={auditLogs}
        columns={columns}
        keyExtractor={(l) => l.id}
        searchPlaceholder="Search actor, module, target..."
        searchFilter={(l, q) =>
          l.actorName.toLowerCase().includes(q) ||
          l.action.toLowerCase().includes(q) ||
          l.target.toLowerCase().includes(q)
        }
      />
    </AnimatedPage>
  )
}

export function AdminSettingsPage() {
  const { settings, updateSettings } = useAppStore()
  const accessToken = useAuthStore((s) => s.accessToken)
  const [form, setForm] = React.useState(settings)
  const [saving, setSaving] = React.useState(false)

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    adminApi
      .getSettings()
      .then((remoteSettings) => {
        if (!active) return
        useAppStore.setState({ settings: remoteSettings })
        setForm(remoteSettings)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (accessToken) {
      setSaving(true)
      try {
        const saved = await adminApi.updateSettings(form)
        useAppStore.setState({ settings: saved })
        setForm(saved)
        toast.success('Platform settings saved to SQL Server.')
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to save platform settings.')
      } finally {
        setSaving(false)
      }
      return
    }
    updateSettings(form)
    toast.success('Platform settings saved to demo storage.')
  }

  return (
    <AnimatedPage>
      <PageHeader
        title="System Settings"
        description="Configure global SaaS billing rules, notifications, and integration toggles."
        breadcrumbs={[{ label: 'Super Admin', to: '/admin/dashboard' }, { label: 'System Settings' }]}
      />

      <form onSubmit={handleSave} className="max-w-3xl space-y-6">
        <SectionCard title="General Platform Configuration">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Platform Name"><Input value={form.platformName} onChange={(e) => setForm({ ...form, platformName: e.target.value })} /></FormField>
            <FormField label="Support Email"><Input value={form.supportEmail} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} /></FormField>
            <FormField label="Support Phone"><Input value={form.supportPhone} onChange={(e) => setForm({ ...form, supportPhone: e.target.value })} /></FormField>
            <FormField label="Default Currency"><Input value={form.defaultCurrency} onChange={(e) => setForm({ ...form, defaultCurrency: e.target.value })} /></FormField>
            <FormField label="GST / Tax Rate (%)"><Input type="number" value={form.taxRatePercent} onChange={(e) => setForm({ ...form, taxRatePercent: Number(e.target.value) })} /></FormField>
            <FormField label="Daily Late Fee (INR)"><Input type="number" value={form.lateFeePerDay} onChange={(e) => setForm({ ...form, lateFeePerDay: Number(e.target.value) })} /></FormField>
            <FormField label="Default Electricity Rate (₹/kWh)"><Input type="number" min={1} value={form.electricityRatePerUnit ?? 8} onChange={(e) => setForm({ ...form, electricityRatePerUnit: Number(e.target.value) })} /></FormField>
            <FormField label="Default Electricity Load Limit (kWh)"><Input type="number" min={50} step={50} value={form.electricityLoadLimit ?? 300} onChange={(e) => setForm({ ...form, electricityLoadLimit: Number(e.target.value) })} /></FormField>
          </div>
        </SectionCard>

        <SectionCard title="Operational & Notification Channels">
          <div className="space-y-3 text-sm">
            {[
              { key: 'autoApproveProperties', label: 'Auto-approve newly registered properties' },
              { key: 'emailNotificationsEnabled', label: 'Enable Email notifications (SMTP / SendGrid ready)' },
              { key: 'smsNotificationsEnabled', label: 'Enable SMS alerts for rent due dates' },
              { key: 'fcmPushEnabled', label: 'Enable Firebase Cloud Messaging (FCM) push hooks' },
            ].map((item) => (
              <label key={item.key} className="flex items-center justify-between rounded-lg border border-[#E5E3DC] dark:border-slate-800 p-3 cursor-pointer">
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(form[item.key as keyof typeof form])}
                  onChange={(e) => setForm({ ...form, [item.key]: e.target.checked })}
                  className="h-4 w-4 accent-[#0F766E]"
                />
              </label>
            ))}
          </div>
        </SectionCard>

        <Button type="submit" variant="primary" disabled={saving}>
          <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save System Settings'}
        </Button>
      </form>
    </AnimatedPage>
  )
}
