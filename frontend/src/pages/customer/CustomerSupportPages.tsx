import * as React from 'react'
import { Plus, Megaphone, Eye } from 'lucide-react'
import { AnimatedPage } from '@/components/common/AnimatedPage'
import { PageHeader } from '@/components/common/PageHeader'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/modals/Modal'
import { FormField, Input, Select, Textarea } from '@/components/common/Input'
import { useAppStore } from '@/store/useAppStore'
import { useAuthStore } from '@/store/useAuthStore'
import { customerApi } from '@/services/api/customerApi'
import type { Complaint, MaintenanceRequest, PriorityLevel, VisitorRecord } from '@/types'
import { formatDateTime } from '@/utils/formatters'
import { toast } from 'sonner'

function useCurrentCustomer() {
  const { currentUser } = useAuthStore()
  const { customers } = useAppStore()
  return customers.find((c) => c.id === (currentUser?.customerId ?? 'CUST-001')) ?? customers[0]
}

export function CustomerMaintenancePage() {
  const { accessToken } = useAuthStore()
  const customer = useCurrentCustomer()
  const { maintenance, createMaintenanceRequest } = useAppStore()
  const myMaint = maintenance.filter((m) => m.customerId === customer.id)
  const [open, setOpen] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [form, setForm] = React.useState({
    title: '',
    category: 'Electrical' as MaintenanceRequest['category'],
    priority: 'Medium' as PriorityLevel,
    description: '',
  })

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    Promise.all([customerApi.getMaintenance(), customerApi.getCustomers()])
      .then(([remoteMaintenance, remoteCustomers]) => {
        if (!active) return
        useAppStore.setState({ maintenance: remoteMaintenance, customers: remoteCustomers })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.title.trim()) return toast.error('Issue title is required')
    if (accessToken) {
      setSaving(true)
      try {
        const created = await customerApi.createMaintenance({
          propertyId: customer.propertyId,
          unitId: customer.unitId,
          customerId: customer.id,
          ...form,
        })
        useAppStore.setState((s) => ({ maintenance: [created, ...s.maintenance] }))
        toast.success('Maintenance request submitted! Your Manager has been notified.')
        setForm({ title: '', category: 'Electrical', priority: 'Medium', description: '' })
        setOpen(false)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to submit maintenance request.')
      } finally {
        setSaving(false)
      }
      return
    }

    createMaintenanceRequest({
      propertyId: customer.propertyId,
      unitId: customer.unitId,
      customerId: customer.id,
      ...form,
    })
    toast.success('Maintenance request submitted! Your Manager has been notified.')
    setForm({ title: '', category: 'Electrical', priority: 'Medium', description: '' })
    setOpen(false)
  }

  const columns: Column<MaintenanceRequest>[] = [
    { key: 'ticket', header: 'Ticket', render: (m) => <div><p className="font-semibold">{m.title}</p><p className="text-xs text-[#5C6B73]">{m.ticketNumber} • {m.category}</p></div> },
    { key: 'tech', header: 'Assigned Technician', render: (m) => <span className="text-xs text-[#5C6B73]">{m.assignedTechnician ?? 'Pending assignment'}</span> },
    { key: 'prio', header: 'Priority', render: (m) => <StatusBadge status={m.priority} /> },
    { key: 'status', header: 'Status', render: (m) => <StatusBadge status={m.status} /> },
    { key: 'updated', header: 'Last Updated', render: (m) => <span className="text-xs text-[#5C6B73]">{formatDateTime(m.updatedAt)}</span> },
  ]

  return (
    <AnimatedPage>
      <PageHeader
        title="Maintenance Requests"
        description="Submit repair requests and monitor live technician updates from your property manager."
        breadcrumbs={[{ label: 'Customer', to: '/customer/dashboard' }, { label: 'Maintenance' }]}
        actions={<Button variant="primary" onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New Request</Button>}
      />
      <DataTable data={myMaint} columns={columns} keyExtractor={(m) => m.id} />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create Maintenance Request"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" disabled={saving} onClick={handleSubmit}>
              {saving ? 'Submitting...' : 'Submit Request'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Issue Summary" required><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Bathroom geyser not heating" /></FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Category">
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as MaintenanceRequest['category'] })}>
                {(['Electrical', 'Plumbing', 'HVAC / AC', 'Carpentry', 'Internet / Wi-Fi', 'Housekeeping', 'Other'] as const).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </FormField>
            <FormField label="Priority">
              <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as PriorityLevel })}>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </Select>
            </FormField>
          </div>
          <FormField label="Details"><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe the issue and preferred visit time..." /></FormField>
        </form>
      </Modal>
    </AnimatedPage>
  )
}

export function CustomerComplaintsPage() {
  const { accessToken } = useAuthStore()
  const customer = useCurrentCustomer()
  const { complaints, createComplaint } = useAppStore()
  const myComplaints = complaints.filter((c) => c.customerId === customer.id)
  const [open, setOpen] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [viewing, setViewing] = React.useState<Complaint | null>(null)
  const [form, setForm] = React.useState({
    subject: '',
    category: 'Amenities' as Complaint['category'],
    priority: 'Medium' as PriorityLevel,
    description: '',
  })

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    Promise.all([customerApi.getComplaints(), customerApi.getCustomers()])
      .then(([remoteComplaints, remoteCustomers]) => {
        if (!active) return
        useAppStore.setState({ complaints: remoteComplaints, customers: remoteCustomers })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.subject.trim()) return toast.error('Complaint subject is required')
    if (accessToken) {
      setSaving(true)
      try {
        const created = await customerApi.createComplaint({
          propertyId: customer.propertyId,
          unitId: customer.unitId,
          customerId: customer.id,
          ...form,
        })
        useAppStore.setState((s) => ({ complaints: [created, ...s.complaints] }))
        toast.success('Complaint raised! It is now live on your Manager & Super Admin dashboards.')
        setForm({ subject: '', category: 'Amenities', priority: 'Medium', description: '' })
        setOpen(false)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to submit complaint.')
      } finally {
        setSaving(false)
      }
      return
    }

    createComplaint({
      propertyId: customer.propertyId,
      unitId: customer.unitId,
      customerId: customer.id,
      customerName: customer.fullName,
      ...form,
    })
    toast.success('Complaint raised! It is now live on your Manager & Super Admin dashboards.')
    setForm({ subject: '', category: 'Amenities', priority: 'Medium', description: '' })
    setOpen(false)
  }

  const columns: Column<Complaint>[] = [
    { key: 'subj', header: 'Complaint', render: (c) => <div><p className="font-semibold">{c.subject}</p><p className="text-xs text-[#5C6B73]">{c.complaintNumber} • {c.category}</p></div> },
    { key: 'prio', header: 'Priority', render: (c) => <StatusBadge status={c.priority} /> },
    { key: 'status', header: 'Resolution Status', render: (c) => <StatusBadge status={c.status} /> },
    { key: 'updated', header: 'Last Update', render: (c) => <span className="text-xs text-[#5C6B73]">{formatDateTime(c.updatedAt)}</span> },
    { key: 'act', header: 'Timeline', render: (c) => <Button size="sm" variant="outline" onClick={() => setViewing(c)}><Eye className="h-3.5 w-3.5" /> Track</Button> },
  ]

  return (
    <AnimatedPage>
      <PageHeader
        title="My Complaints"
        description="Raise service complaints and track live resolution updates from management."
        breadcrumbs={[{ label: 'Customer', to: '/customer/dashboard' }, { label: 'Complaints' }]}
        actions={<Button variant="primary" onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Submit Complaint</Button>}
      />
      <DataTable data={myComplaints} columns={columns} keyExtractor={(c) => c.id} />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Submit a Complaint"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" disabled={saving} onClick={handleSubmit}>
              {saving ? 'Submitting...' : 'Submit Complaint'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Subject" required><Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="e.g. Corridor lighting flickering" /></FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Category">
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Complaint['category'] })}>
                {(['Amenities', 'Billing', 'Cleanliness', 'Noise / Discipline', 'Security', 'Staff Behavior', 'Other'] as const).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </FormField>
            <FormField label="Priority">
              <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as PriorityLevel })}>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </Select>
            </FormField>
          </div>
          <FormField label="Description"><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></FormField>
        </form>
      </Modal>

      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title={viewing ? `${viewing.complaintNumber} — Resolution History` : ''}>
        {viewing && (
          <div className="space-y-3">
            <p className="text-sm text-[#5C6B73] dark:text-slate-300 bg-white/50 dark:bg-white/5 border border-white/40 dark:border-white/10 rounded-lg p-3">{viewing.description}</p>
            {viewing.history.map((h, i) => (
              <div key={i} className="rounded-lg border border-[#E5E3DC] p-3 text-xs space-y-1">
                <div className="flex justify-between font-semibold"><span>{h.actor}</span><StatusBadge status={h.status} /></div>
                <p className="text-[#5C6B73]">{h.note}</p>
                <p className="text-[10px] text-slate-400">{formatDateTime(h.timestamp)}</p>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </AnimatedPage>
  )
}

export function CustomerVisitorsPage() {
  const { accessToken } = useAuthStore()
  const customer = useCurrentCustomer()
  const { visitors, addVisitor } = useAppStore()
  const myVisitors = visitors.filter((v) => v.customerId === customer.id)
  const [open, setOpen] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [form, setForm] = React.useState({
    visitorName: '',
    phone: '',
    purpose: 'Personal Visit',
    vehicleNumber: '',
    expectedDate: new Date().toISOString().slice(0, 10),
  })

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    Promise.all([customerApi.getVisitors(), customerApi.getCustomers()])
      .then(([remoteVisitors, remoteCustomers]) => {
        if (!active) return
        useAppStore.setState({ visitors: remoteVisitors, customers: remoteCustomers })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])

  const handleCreateVisitor = async () => {
    if (!form.visitorName.trim()) return toast.error('Visitor name is required')
    if (accessToken) {
      setSaving(true)
      try {
        const created = await customerApi.createVisitor({
          ...form,
          propertyId: customer.propertyId,
          customerId: customer.id,
          unitId: customer.unitId,
          status: 'Expected',
        })
        useAppStore.setState((s) => ({ visitors: [created, ...s.visitors] }))
        toast.success('Expected visitor pre-registered! Gate pass generated.')
        setOpen(false)
        setForm({ ...form, visitorName: '', phone: '', vehicleNumber: '' })
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to register visitor.')
      } finally {
        setSaving(false)
      }
      return
    }

    addVisitor({
      ...form,
      propertyId: customer.propertyId,
      customerId: customer.id,
      unitId: customer.unitId,
      status: 'Expected',
    })
    toast.success('Expected visitor pre-registered! Gate pass generated.')
    setOpen(false)
    setForm({ ...form, visitorName: '', phone: '', vehicleNumber: '' })
  }

  const columns: Column<VisitorRecord>[] = [
    { key: 'pass', header: 'Gate Pass', render: (v) => <span className="font-mono text-xs font-bold text-[#0F766E]">{v.passCode}</span> },
    { key: 'name', header: 'Visitor', render: (v) => <div><p className="font-semibold">{v.visitorName}</p><p className="text-xs text-[#5C6B73]">{v.phone} • {v.purpose}</p></div> },
    { key: 'date', header: 'Expected Date', render: (v) => <span className="text-xs">{v.expectedDate}</span> },
    { key: 'status', header: 'Status', render: (v) => <StatusBadge status={v.status} /> },
  ]

  return (
    <AnimatedPage>
      <PageHeader
        title="Visitor Information"
        description="Pre-register expected guests for quick gate pass check-in and review visitor history."
        breadcrumbs={[{ label: 'Customer', to: '/customer/dashboard' }, { label: 'Visitors' }]}
        actions={<Button variant="primary" onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Submit Expected Visitor</Button>}
      />
      <DataTable data={myVisitors} columns={columns} keyExtractor={(v) => v.id} />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Pre-Register Expected Visitor"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" disabled={saving} onClick={handleCreateVisitor}>
              {saving ? 'Generating...' : 'Generate Gate Pass'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Visitor Name" required><Input value={form.visitorName} onChange={(e) => setForm({ ...form, visitorName: e.target.value })} /></FormField>
            <FormField label="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Expected Date"><Input type="date" value={form.expectedDate} onChange={(e) => setForm({ ...form, expectedDate: e.target.value })} /></FormField>
            <FormField label="Purpose"><Input value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} /></FormField>
          </div>
          <FormField label="Vehicle Number (Optional)"><Input value={form.vehicleNumber} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })} /></FormField>
        </div>
      </Modal>
    </AnimatedPage>
  )
}

export function CustomerAnnouncementsPage() {
  const { accessToken } = useAuthStore()
  const customer = useCurrentCustomer()
  const { announcements } = useAppStore()
  const myAnns = announcements.filter(
    (a) => a.status === 'Published' && (a.propertyId === customer.propertyId || a.propertyId === 'ALL')
  )

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    Promise.all([customerApi.getAnnouncements(), customerApi.getCustomers()])
      .then(([remoteAnnouncements, remoteCustomers]) => {
        if (!active) return
        useAppStore.setState({ announcements: remoteAnnouncements, customers: remoteCustomers })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])

  return (
    <AnimatedPage>
      <PageHeader
        title="Property Announcements"
        description="Important circulars, maintenance schedules, and community notices."
        breadcrumbs={[{ label: 'Customer', to: '/customer/dashboard' }, { label: 'Announcements' }]}
      />
      <div className="space-y-4">
        {myAnns.map((a) => (
          <div key={a.id} className="rounded-xl border border-white/40 dark:border-white/10 bg-white/65 dark:bg-obsidian-900/55 backdrop-blur-xl p-5 shadow-card space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-[#0C1214] dark:text-white flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-[#0F766E] dark:text-teal-300" /> {a.title}
              </h3>
              <span className="rounded bg-[#F0FDFA]/80 dark:bg-teal-950/60 px-2.5 py-0.5 text-xs font-semibold text-[#0F766E] dark:text-teal-300">{a.category}</span>
            </div>
            <p className="text-sm text-[#5C6B73] leading-relaxed">{a.content}</p>
            <p className="text-xs text-slate-400">Posted by {a.authorName} • {formatDateTime(a.publishedAt)}</p>
          </div>
        ))}
      </div>
    </AnimatedPage>
  )
}
