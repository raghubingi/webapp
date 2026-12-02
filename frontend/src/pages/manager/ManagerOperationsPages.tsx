import * as React from 'react'
import { Plus, Download, Trash2, CheckCircle2, LogOut as LogOutIcon } from 'lucide-react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
import { AnimatedPage } from '@/components/common/AnimatedPage'
import { PageHeader } from '@/components/common/PageHeader'
import { SectionCard } from '@/components/cards/StatCard'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/modals/Modal'
import { FormField, Input, Select, Textarea } from '@/components/common/Input'
import { useAppStore } from '@/store/useAppStore'
import { useAuthStore } from '@/store/useAuthStore'
import { managerApi } from '@/services/api/managerApi'
import type {
  Announcement,
  Complaint,
  ComplaintStatus,
  MaintenanceRequest,
  MaintenanceStatus,
  PriorityLevel,
  VisitorRecord,
} from '@/types'
import { exportToCsv, formatCurrency, formatDateTime } from '@/utils/formatters'
import { cn } from '@/utils/cn'
import { toast } from 'sonner'

function useAssignedIds() {
  const { currentUser } = useAuthStore()
  return currentUser?.assignedPropertyIds ?? ['PROP-001', 'PROP-002', 'PROP-005']
}

export function ManagerMaintenancePage() {
  const assignedIds = useAssignedIds()
  const accessToken = useAuthStore((s) => s.accessToken)
  const { maintenance, properties, units, updateMaintenanceRequest } = useAppStore()
  const myMaint = maintenance.filter((m) => assignedIds.includes(m.propertyId))
  const [selected, setSelected] = React.useState<MaintenanceRequest | null>(null)
  const [tech, setTech] = React.useState('')
  const [status, setStatus] = React.useState<MaintenanceStatus>('Assigned')
  const [notes, setNotes] = React.useState('')
  const [saving, setSaving] = React.useState(false)

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    Promise.all([
      managerApi.getMaintenance(),
      managerApi.getProperties(),
      managerApi.getUnits(),
    ])
      .then(([remoteMaint, remoteProps, remoteUnits]) => {
        if (!active) return
        useAppStore.setState({
          maintenance: remoteMaint,
          properties: remoteProps,
          units: remoteUnits,
        })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])

  const openManage = (m: MaintenanceRequest) => {
    setSelected(m)
    setTech(m.assignedTechnician ?? 'Manoj Electricals (Demo Tech)')
    setStatus(m.status)
    setNotes(m.resolutionNotes ?? '')
  }

  const columns: Column<MaintenanceRequest>[] = [
    { key: 'ticket', header: 'Ticket', render: (m) => <div><p className="font-semibold">{m.title}</p><p className="text-xs text-[#5C6B73]">{m.ticketNumber} • {m.category}</p></div> },
    { key: 'loc', header: 'Property / Unit', render: (m) => <span className="text-xs">{properties.find((p) => p.id === m.propertyId)?.name} • <strong>{units.find((u) => u.id === m.unitId)?.unitNumber}</strong></span> },
    { key: 'tech', header: 'Technician', render: (m) => <span className="text-xs text-[#5C6B73]">{m.assignedTechnician ?? 'Unassigned'}</span> },
    { key: 'prio', header: 'Priority', render: (m) => <StatusBadge status={m.priority} /> },
    { key: 'status', header: 'Status', render: (m) => <StatusBadge status={m.status} /> },
    { key: 'actions', header: 'Action', render: (m) => <Button size="sm" variant="outline" onClick={() => openManage(m)}>Manage</Button> },
  ]

  return (
    <AnimatedPage>
      <PageHeader
        title="Maintenance Management"
        description="Assign demo technicians, track repairs, and notify residents automatically."
        breadcrumbs={[{ label: 'Manager', to: '/manager/dashboard' }, { label: 'Maintenance' }]}
      />
      <DataTable
        data={myMaint}
        columns={columns}
        keyExtractor={(m) => m.id}
        searchPlaceholder="Search tickets..."
        searchFilter={(m, q) => m.title.toLowerCase().includes(q) || m.ticketNumber.toLowerCase().includes(q)}
      />

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.ticketNumber} — ${selected.title}` : ''}
        footer={
          <>
            <Button variant="outline" onClick={() => setSelected(null)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={saving}
              onClick={async () => {
                if (!selected) return
                if (accessToken) {
                  setSaving(true)
                  try {
                    const updated = await managerApi.updateMaintenance(selected.id, {
                      assignedTechnician: tech,
                      status,
                      resolutionNotes: notes,
                    })
                    useAppStore.setState((s) => ({
                      maintenance: s.maintenance.map((m) => (m.id === selected.id ? updated : m)),
                    }))
                    toast.success('Maintenance ticket updated — Customer notified!')
                    setSelected(null)
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Failed to update maintenance ticket.')
                  } finally {
                    setSaving(false)
                  }
                  return
                }
                updateMaintenanceRequest(selected.id, { assignedTechnician: tech, status, resolutionNotes: notes })
                toast.success('Maintenance ticket updated — Customer notified!')
                setSelected(null)
              }}
            >
              {saving ? 'Saving...' : 'Save Update'}
            </Button>
          </>
        }
      >
        {selected && (
          <div className="space-y-4">
            <p className="text-sm text-[#5C6B73] dark:text-slate-300 bg-white/50 dark:bg-white/5 border border-white/40 dark:border-white/10 rounded-lg p-3">{selected.description}</p>
            <FormField label="Assign Demo Technician">
              <Select value={tech} onChange={(e) => setTech(e.target.value)}>
                <option value="Manoj Electricals (Demo Tech)">Manoj Electricals (Demo Tech)</option>
                <option value="Ravi Plumbing Services (Demo Tech)">Ravi Plumbing Services (Demo Tech)</option>
                <option value="CoolAir HVAC Team (Demo Tech)">CoolAir HVAC Team (Demo Tech)</option>
                <option value="In-House Facility Team">In-House Facility Team</option>
              </Select>
            </FormField>
            <FormField label="Status">
              <Select value={status} onChange={(e) => setStatus(e.target.value as MaintenanceStatus)}>
                {(['Open', 'Assigned', 'In Progress', 'Resolved', 'Closed'] as MaintenanceStatus[]).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </Select>
            </FormField>
            <FormField label="Resolution Notes">
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
            </FormField>
          </div>
        )}
      </Modal>
    </AnimatedPage>
  )
}

export function ManagerComplaintsPage() {
  const assignedIds = useAssignedIds()
  const { currentUser, accessToken } = useAuthStore()
  const { complaints, properties, customers, updateComplaint } = useAppStore()
  const myComplaints = complaints.filter((c) => assignedIds.includes(c.propertyId))
  const [selected, setSelected] = React.useState<Complaint | null>(null)
  const [status, setStatus] = React.useState<ComplaintStatus>('In Progress')
  const [priority, setPriority] = React.useState<PriorityLevel>('Medium')
  const [note, setNote] = React.useState('')
  const [saving, setSaving] = React.useState(false)

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    Promise.all([
      managerApi.getComplaints(),
      managerApi.getProperties(),
      managerApi.getCustomers(),
    ])
      .then(([remoteComplaints, remoteProps, remoteCustomers]) => {
        if (!active) return
        useAppStore.setState({
          complaints: remoteComplaints,
          properties: remoteProps,
          customers: remoteCustomers,
        })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])

  const columns: Column<Complaint>[] = [
    { key: 'subj', header: 'Complaint', render: (c) => <div><p className="font-semibold">{c.subject}</p><p className="text-xs text-[#5C6B73]">{c.complaintNumber} • {c.category}</p></div> },
    { key: 'cust', header: 'Resident', render: (c) => <span className="text-xs font-medium">{customers.find((x) => x.id === c.customerId)?.fullName} ({properties.find((p) => p.id === c.propertyId)?.name})</span> },
    { key: 'prio', header: 'Priority', render: (c) => <StatusBadge status={c.priority} /> },
    { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
    {
      key: 'act',
      header: 'Action',
      render: (c) => (
        <Button
          size="sm"
          variant="primary"
          onClick={() => {
            setSelected(c)
            setStatus(c.status)
            setPriority(c.priority)
            setNote('')
          }}
        >
          Update
        </Button>
      ),
    },
  ]

  return (
    <AnimatedPage>
      <PageHeader
        title="Complaint Management"
        description="Resolve resident complaints with live cross-role status synchronization."
        breadcrumbs={[{ label: 'Manager', to: '/manager/dashboard' }, { label: 'Complaints' }]}
      />
      <DataTable
        data={myComplaints}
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
            <Button variant="outline" onClick={() => setSelected(null)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={saving}
              onClick={async () => {
                if (!selected) return
                if (accessToken) {
                  setSaving(true)
                  try {
                    const updated = await managerApi.updateComplaint(selected.id, {
                      status,
                      priority,
                    })
                    useAppStore.setState((s) => ({
                      complaints: s.complaints.map((c) => (c.id === selected.id ? updated : c)),
                    }))
                    toast.success('Complaint updated! The Customer portal now reflects this status.')
                    setSelected(null)
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Failed to update complaint.')
                  } finally {
                    setSaving(false)
                  }
                  return
                }
                updateComplaint(selected.id, {
                  status,
                  priority,
                  note: note || `Manager changed status to ${status}`,
                  actor: currentUser?.name || 'Property Manager',
                })
                toast.success('Complaint updated! The Customer portal now reflects this status.')
                setSelected(null)
              }}
            >
              {saving ? 'Saving...' : 'Save & Notify Resident'}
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
            <FormField label="Resolution Remark">
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Describe action taken..." />
            </FormField>
            <div className="space-y-2 max-h-36 overflow-y-auto">
              {selected.history.map((h, idx) => (
                <div key={idx} className="rounded border border-[#E5E3DC] p-2 text-xs">
                  <span className="font-semibold">{h.actor}</span> ({h.status}): {h.note}
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </AnimatedPage>
  )
}

export function ManagerVisitorsPage() {
  const assignedIds = useAssignedIds()
  const accessToken = useAuthStore((s) => s.accessToken)
  const { properties, visitors, addVisitor, updateVisitorStatus } = useAppStore()
  const myProps = properties.filter((p) => assignedIds.includes(p.id))
  const myVisitors = visitors.filter((v) => assignedIds.includes(v.propertyId))
  const [open, setOpen] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [updatingId, setUpdatingId] = React.useState<string | null>(null)
  const [form, setForm] = React.useState({
    propertyId: myProps[0]?.id ?? 'PROP-001',
    visitorName: '',
    phone: '',
    purpose: 'Personal Visit',
    vehicleNumber: '',
    expectedDate: new Date().toISOString().slice(0, 10),
  })

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    Promise.all([managerApi.getVisitors(), managerApi.getProperties()])
      .then(([remoteVisitors, remoteProps]) => {
        if (!active) return
        useAppStore.setState({
          visitors: remoteVisitors,
          properties: remoteProps,
        })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])

  React.useEffect(() => {
    if (myProps[0] && !myProps.some((p) => p.id === form.propertyId)) {
      setForm((prev) => ({ ...prev, propertyId: myProps[0].id }))
    }
  }, [form.propertyId, myProps])

  const handleVisitorStatus = async (v: VisitorRecord, nextStatus: 'Checked In' | 'Checked Out') => {
    if (accessToken) {
      setUpdatingId(v.id)
      try {
        const updated = await managerApi.updateVisitorStatus(v.id, nextStatus)
        useAppStore.setState((s) => ({
          visitors: s.visitors.map((item) => (item.id === v.id ? updated : item)),
        }))
        if (nextStatus === 'Checked In') {
          toast.success(`${v.visitorName} checked in`)
        } else {
          toast.info(`${v.visitorName} checked out`)
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to update visitor status.')
      } finally {
        setUpdatingId(null)
      }
      return
    }
    updateVisitorStatus(v.id, nextStatus)
    if (nextStatus === 'Checked In') {
      toast.success(`${v.visitorName} checked in`)
    } else {
      toast.info(`${v.visitorName} checked out`)
    }
  }

  const columns: Column<VisitorRecord>[] = [
    { key: 'pass', header: 'Gate Pass', render: (v) => <span className="font-mono text-xs font-bold text-[#0F766E]">{v.passCode}</span> },
    { key: 'name', header: 'Visitor', render: (v) => <div><p className="font-semibold">{v.visitorName}</p><p className="text-xs text-[#5C6B73]">{v.phone} • {v.purpose}</p></div> },
    { key: 'prop', header: 'Property', render: (v) => <span className="text-xs">{properties.find((p) => p.id === v.propertyId)?.name}</span> },
    { key: 'date', header: 'Date / Check-In', render: (v) => <span className="text-xs text-[#5C6B73]">{v.checkInTime ? formatDateTime(v.checkInTime) : v.expectedDate}</span> },
    { key: 'status', header: 'Status', render: (v) => <StatusBadge status={v.status} /> },
    {
      key: 'act',
      header: 'Gate Control',
      render: (v) => (
        <div className="flex gap-1.5">
          {v.status === 'Expected' && (
            <Button size="sm" variant="success" disabled={updatingId === v.id} onClick={() => handleVisitorStatus(v, 'Checked In')}>
              <CheckCircle2 className="h-3.5 w-3.5" /> Check In
            </Button>
          )}
          {v.status === 'Checked In' && (
            <Button size="sm" variant="outline" disabled={updatingId === v.id} onClick={() => handleVisitorStatus(v, 'Checked Out')}>
              <LogOutIcon className="h-3.5 w-3.5" /> Check Out
            </Button>
          )}
        </div>
      ),
    },
  ]

  return (
    <AnimatedPage>
      <PageHeader
        title="Visitor Management"
        description="Track gate passes, expected guests, and live entry/exit logs."
        breadcrumbs={[{ label: 'Manager', to: '/manager/dashboard' }, { label: 'Visitors' }]}
        actions={<Button variant="primary" onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Log Visitor</Button>}
      />
      <DataTable
        data={myVisitors}
        columns={columns}
        keyExtractor={(v) => v.id}
        searchPlaceholder="Search visitors or pass code..."
        searchFilter={(v, q) => v.visitorName.toLowerCase().includes(q) || v.passCode.toLowerCase().includes(q)}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Log New Visitor"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={saving}
              onClick={async () => {
                if (!form.visitorName.trim()) return toast.error('Visitor name is required')
                if (accessToken) {
                  setSaving(true)
                  try {
                    const created = await managerApi.createVisitor({
                      propertyId: form.propertyId,
                      visitorName: form.visitorName,
                      phone: form.phone,
                      purpose: form.purpose,
                      vehicleNumber: form.vehicleNumber || undefined,
                      expectedDate: form.expectedDate,
                      status: 'Checked In',
                    })
                    useAppStore.setState((s) => ({ visitors: [created, ...s.visitors] }))
                    toast.success('Visitor checked in & gate pass issued')
                    setOpen(false)
                    setForm((prev) => ({ ...prev, visitorName: '', phone: '', vehicleNumber: '' }))
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Failed to log visitor.')
                  } finally {
                    setSaving(false)
                  }
                  return
                }
                addVisitor({ ...form, status: 'Checked In', checkInTime: new Date().toISOString() })
                toast.success('Visitor checked in & gate pass issued')
                setOpen(false)
              }}
            >
              {saving ? 'Saving...' : 'Check In Visitor'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <FormField label="Property">
            <Select value={form.propertyId} onChange={(e) => setForm({ ...form, propertyId: e.target.value })}>
              {myProps.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Visitor Name" required><Input value={form.visitorName} onChange={(e) => setForm({ ...form, visitorName: e.target.value })} /></FormField>
            <FormField label="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Purpose"><Input value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} /></FormField>
            <FormField label="Vehicle Number"><Input value={form.vehicleNumber} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })} placeholder="KA-01-XX-1234" /></FormField>
          </div>
        </div>
      </Modal>
    </AnimatedPage>
  )
}

export function ManagerAnnouncementsPage() {
  const assignedIds = useAssignedIds()
  const { currentUser, accessToken } = useAuthStore()
  const { properties, announcements, addAnnouncement, deleteAnnouncement } = useAppStore()
  const myProps = properties.filter((p) => assignedIds.includes(p.id))
  const myAnns = announcements.filter((a) => assignedIds.includes(a.propertyId) || a.propertyId === 'ALL')
  const [open, setOpen] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [deletingId, setDeletingId] = React.useState<string | null>(null)
  const [form, setForm] = React.useState({
    propertyId: myProps[0]?.id ?? 'PROP-001',
    title: '',
    content: '',
    category: 'General' as Announcement['category'],
    status: 'Published' as Announcement['status'],
  })

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    Promise.all([managerApi.getAnnouncements(), managerApi.getProperties()])
      .then(([remoteAnns, remoteProps]) => {
        if (!active) return
        useAppStore.setState({
          announcements: remoteAnns,
          properties: remoteProps,
        })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])

  React.useEffect(() => {
    if (myProps[0] && !myProps.some((p) => p.id === form.propertyId)) {
      setForm((prev) => ({ ...prev, propertyId: myProps[0].id }))
    }
  }, [form.propertyId, myProps])

  const handleDeleteAnnouncement = async (id: string) => {
    if (accessToken) {
      setDeletingId(id)
      try {
        await managerApi.deleteAnnouncement(id)
        useAppStore.setState((s) => ({
          announcements: s.announcements.filter((item) => item.id !== id),
        }))
        toast.success('Announcement removed')
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to remove announcement.')
      } finally {
        setDeletingId(null)
      }
      return
    }
    deleteAnnouncement(id)
    toast.success('Announcement removed')
  }

  return (
    <AnimatedPage>
      <PageHeader
        title="Property Announcements"
        description="Publish notices, maintenance advisories, and community updates directly to resident portals."
        breadcrumbs={[{ label: 'Manager', to: '/manager/dashboard' }, { label: 'Announcements' }]}
        actions={<Button variant="primary" onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Create Announcement</Button>}
      />

      <div className="space-y-4">
        {myAnns.map((a) => (
          <div key={a.id} className="rounded-xl border border-white/40 dark:border-white/10 bg-white/65 dark:bg-obsidian-900/55 backdrop-blur-xl p-5 shadow-card flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold text-[#0C1214] dark:text-white">{a.title}</h3>
                <StatusBadge status={a.status} />
                <span className="rounded bg-[#F0FDFA]/80 dark:bg-teal-950/60 px-2 py-0.5 text-[11px] font-semibold text-[#0F766E] dark:text-teal-300">{a.category}</span>
              </div>
              <p className="text-sm text-[#5C6B73]">{a.content}</p>
              <p className="text-xs text-slate-400">
                {properties.find((p) => p.id === a.propertyId)?.name ?? 'All Properties'} • Published {formatDateTime(a.publishedAt)}
              </p>
            </div>
            <Button size="icon" variant="ghost" className="text-[#DC2626]" disabled={deletingId === a.id} onClick={() => handleDeleteAnnouncement(a.id)}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Publish Announcement"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={saving}
              onClick={async () => {
                if (!form.title.trim() || !form.content.trim()) return toast.error('Title and content required.')
                if (accessToken) {
                  setSaving(true)
                  try {
                    const created = await managerApi.createAnnouncement({
                      propertyId: form.propertyId,
                      title: form.title,
                      content: form.content,
                      category: form.category,
                      status: form.status,
                      authorName: currentUser?.name || 'Manager',
                      authorRole: 'MANAGER',
                    })
                    useAppStore.setState((s) => ({
                      announcements: [created, ...s.announcements],
                    }))
                    toast.success('Announcement published to residents!')
                    setOpen(false)
                    setForm({ ...form, title: '', content: '' })
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Failed to publish announcement.')
                  } finally {
                    setSaving(false)
                  }
                  return
                }
                addAnnouncement({ ...form, authorName: currentUser?.name || 'Manager', authorRole: 'MANAGER' })
                toast.success('Announcement published to residents!')
                setOpen(false)
                setForm({ ...form, title: '', content: '' })
              }}
            >
              {saving ? 'Publishing...' : 'Publish Now'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Target Property">
              <Select value={form.propertyId} onChange={(e) => setForm({ ...form, propertyId: e.target.value })}>
                {myProps.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </FormField>
            <FormField label="Category">
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Announcement['category'] })}>
                <option value="General">General</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Billing">Billing</option>
                <option value="Event">Event</option>
                <option value="Emergency">Emergency</option>
              </Select>
            </FormField>
          </div>
          <FormField label="Title" required><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></FormField>
          <FormField label="Message" required><Textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></FormField>
        </div>
      </Modal>
    </AnimatedPage>
  )
}

export function ManagerReportsPage() {
  const assignedIds = useAssignedIds()
  const accessToken = useAuthStore((s) => s.accessToken)
  const { properties, units, customers, invoices, maintenance, complaints } = useAppStore()
  const myProps = properties.filter((p) => assignedIds.includes(p.id))
  const [tab, setTab] = React.useState<'Occupancy' | 'Rent Collection' | 'Pending Rent' | 'Customer' | 'Maintenance' | 'Complaint'>('Occupancy')

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    Promise.all([
      managerApi.getProperties(),
      managerApi.getUnits(),
      managerApi.getCustomers(),
      managerApi.getInvoices(),
      managerApi.getMaintenance(),
      managerApi.getComplaints(),
    ])
      .then(([remoteProps, remoteUnits, remoteCustomers, remoteInvoices, remoteMaint, remoteComplaints]) => {
        if (!active) return
        useAppStore.setState({
          properties: remoteProps,
          units: remoteUnits,
          customers: remoteCustomers,
          invoices: remoteInvoices,
          maintenance: remoteMaint,
          complaints: remoteComplaints,
        })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])

  const chartData = myProps.map((p) => {
    const pUnits = units.filter((u) => u.propertyId === p.id)
    const occ = pUnits.filter((u) => u.status === 'Occupied' || u.status === 'Partially Occupied').length
    return { name: p.name.split(' ').slice(0, 2).join(' '), occupied: occ, total: pUnits.length }
  })

  const handleExport = () => {
    exportToCsv(
      `manager_${tab.toLowerCase().replace(' ', '_')}_report`,
      customers
        .filter((c) => assignedIds.includes(c.propertyId))
        .map((c) => ({ Customer: c.fullName, Rent: c.monthlyRent, Outstanding: c.outstandingBalance, Status: c.status }))
    )
    toast.success(`Exported ${tab} Report CSV`)
  }

  return (
    <AnimatedPage>
      <PageHeader
        title="Property-Level Reports"
        description="Operational reporting scoped to your assigned properties."
        breadcrumbs={[{ label: 'Manager', to: '/manager/dashboard' }, { label: 'Reports' }]}
        actions={<Button variant="primary" onClick={handleExport}><Download className="h-4 w-4" /> Export CSV</Button>}
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {(['Occupancy', 'Rent Collection', 'Pending Rent', 'Customer', 'Maintenance', 'Complaint'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              'rounded-lg px-3.5 py-2 text-xs font-semibold border transition-colors',
              tab === t ? 'bg-[#0C1214] dark:bg-[#0F766E] text-white border-[#0C1214] dark:border-teal-500/40' : 'bg-white/60 dark:bg-obsidian-900/50 backdrop-blur-md text-[#5C6B73] dark:text-slate-300 border-white/40 dark:border-white/10 hover:bg-white/80 dark:hover:bg-white/10'
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <SectionCard title={`${tab} Analytics`} className="lg:col-span-8">
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E3DC" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#5C6B73' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#5C6B73' }} />
                <Tooltip />
                <Bar dataKey="occupied" name="Occupied Units" fill="#0F766E" radius={[6, 6, 0, 0]} />
                <Bar dataKey="total" name="Total Units" fill="#CBD5E1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
        <SectionCard title="Assigned Portfolio Summary" className="lg:col-span-4">
          <div className="space-y-3 text-sm">
            <div className="flex justify-between py-2 border-b border-[#E5E3DC]"><span className="text-[#5C6B73]">Assigned Properties</span><span className="font-bold">{myProps.length}</span></div>
            <div className="flex justify-between py-2 border-b border-[#E5E3DC]"><span className="text-[#5C6B73]">Pending Invoices</span><span className="font-bold text-[#DC2626]">{formatCurrency(invoices.filter((i) => assignedIds.includes(i.propertyId) && i.status !== 'Paid').reduce((s, i) => s + i.totalAmount, 0))}</span></div>
            <div className="flex justify-between py-2 border-b border-[#E5E3DC]"><span className="text-[#5C6B73]">Maintenance Tickets</span><span className="font-bold">{maintenance.filter((m) => assignedIds.includes(m.propertyId)).length}</span></div>
            <div className="flex justify-between py-2"><span className="text-[#5C6B73]">Complaints Logged</span><span className="font-bold">{complaints.filter((c) => assignedIds.includes(c.propertyId)).length}</span></div>
          </div>
        </SectionCard>
      </div>
    </AnimatedPage>
  )
}
