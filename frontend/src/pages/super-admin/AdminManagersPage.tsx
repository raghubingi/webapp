import * as React from 'react'
import { Plus, Edit2, Building2, Power } from 'lucide-react'
import { AnimatedPage } from '@/components/common/AnimatedPage'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/common/Button'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Modal } from '@/components/modals/Modal'
import { FormField, Input } from '@/components/common/Input'
import { useAppStore } from '@/store/useAppStore'
import { useAuthStore } from '@/store/useAuthStore'
import { adminApi } from '@/services/api/adminApi'
import { ApiError } from '@/services/api/client'
import type { ManagerRecord } from '@/types'
import { formatDate } from '@/utils/formatters'
import { toast } from 'sonner'

export function AdminManagersPage() {
  const { managers, properties, addManager, updateManager, assignPropertiesToManager } = useAppStore()
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<ManagerRecord | null>(null)
  const [assignTarget, setAssignTarget] = React.useState<ManagerRecord | null>(null)
  const [selectedPropIds, setSelectedPropIds] = React.useState<string[]>([])
  const [form, setForm] = React.useState({ name: '', email: '', phone: '', employeeCode: '', city: '' })

  React.useEffect(() => {
    const token = useAuthStore.getState().accessToken
    if (!token) return
    let active = true
    Promise.allSettled([adminApi.getManagers(), adminApi.getProperties()]).then(([mgrsRes, propsRes]) => {
      if (!active) return
      useAppStore.setState((state) => ({
        managers: mgrsRes.status === 'fulfilled' ? mgrsRes.value : state.managers,
        properties: propsRes.status === 'fulfilled' ? propsRes.value : state.properties,
      }))
    })
    return () => {
      active = false
    }
  }, [])

  const openAdd = () => {
    setEditing(null)
    setForm({ name: '', email: '', phone: '', employeeCode: `PM-MGR-${105 + managers.length}`, city: '' })
    setFormOpen(true)
  }

  const openEdit = (m: ManagerRecord) => {
    setEditing(m)
    setForm({ name: m.name, email: m.email, phone: m.phone, employeeCode: m.employeeCode, city: m.city })
    setFormOpen(true)
  }

  const openAssign = (m: ManagerRecord) => {
    setAssignTarget(m)
    setSelectedPropIds(m.assignedPropertyIds)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.email.trim()) return toast.error('Name and email are required.')
    const token = useAuthStore.getState().accessToken
    if (token) {
      try {
        if (editing) {
          const updated = await adminApi.updateManager(editing.id, form)
          useAppStore.setState((state) => ({
            managers: state.managers.map((m) => (m.id === editing.id ? updated : m)),
          }))
          toast.success(`Updated manager ${updated.name}`)
        } else {
          const created = await adminApi.createManager({ ...form, status: 'Active', assignedPropertyIds: [] })
          useAppStore.setState((state) => ({
            managers: [created, ...state.managers],
          }))
          toast.success(`Created manager ${created.name}`)
        }
        setFormOpen(false)
        return
      } catch (err) {
        if (err instanceof ApiError) {
          toast.error(err.message)
          return
        }
      }
    }
    if (editing) {
      updateManager(editing.id, form)
      toast.success(`Updated manager ${form.name}`)
    } else {
      addManager({ ...form, status: 'Active', assignedPropertyIds: [] })
      toast.success(`Created manager ${form.name}`)
    }
    setFormOpen(false)
  }

  const handleToggleStatus = async (m: ManagerRecord) => {
    const next = m.status === 'Active' ? 'Inactive' : 'Active'
    const token = useAuthStore.getState().accessToken
    if (token) {
      try {
        const updated = await adminApi.updateManager(m.id, { status: next })
        useAppStore.setState((state) => ({
          managers: state.managers.map((item) => (item.id === m.id ? updated : item)),
        }))
        toast.info(`${updated.name} marked ${updated.status}`)
        return
      } catch (err) {
        if (err instanceof ApiError) {
          toast.error(err.message)
          return
        }
      }
    }
    updateManager(m.id, { status: next })
    toast.info(`${m.name} marked ${next}`)
  }

  const handleAssignSave = async () => {
    if (!assignTarget) return
    const token = useAuthStore.getState().accessToken
    if (token) {
      try {
        const updated = await adminApi.assignManagerProperties(assignTarget.id, selectedPropIds)
        useAppStore.setState((state) => ({
          managers: state.managers.map((m) => (m.id === assignTarget.id ? updated : m)),
        }))
        toast.success(`Updated property assignments for ${assignTarget.name}`)
        setAssignTarget(null)
        return
      } catch (err) {
        if (err instanceof ApiError) {
          toast.error(err.message)
          return
        }
      }
    }
    assignPropertiesToManager(assignTarget.id, selectedPropIds)
    toast.success(`Updated property assignments for ${assignTarget.name}`)
    setAssignTarget(null)
  }

  const columns: Column<ManagerRecord>[] = [
    {
      key: 'name',
      header: 'Manager',
      sortable: true,
      sortValue: (m) => m.name,
      render: (m) => (
        <div>
          <p className="font-semibold text-[#0C1214] dark:text-white">{m.name}</p>
          <p className="text-xs text-[#5C6B73]">{m.employeeCode} • {m.email}</p>
        </div>
      ),
    },
    { key: 'phone', header: 'Contact', render: (m) => <span className="text-xs">{m.phone}</span> },
    { key: 'city', header: 'City', render: (m) => <span className="text-xs">{m.city}</span> },
    {
      key: 'assigned',
      header: 'Assigned Properties',
      render: (m) => (
        <span className="text-xs font-medium text-[#0C1214] dark:text-blue-300">
          {m.assignedPropertyIds.length} {m.assignedPropertyIds.length === 1 ? 'Property' : 'Properties'}
        </span>
      ),
    },
    { key: 'joined', header: 'Joined', render: (m) => <span className="text-xs text-[#5C6B73]">{formatDate(m.joinedDate)}</span> },
    { key: 'status', header: 'Status', render: (m) => <StatusBadge status={m.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (m) => (
        <div className="flex items-center gap-1">
          <Button size="sm" variant="subtle" onClick={() => openAssign(m)}>
            <Building2 className="h-3.5 w-3.5" /> Assign
          </Button>
          <Button size="icon" variant="ghost" onClick={() => openEdit(m)} title="Edit">
            <Edit2 className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            title={m.status === 'Active' ? 'Deactivate' : 'Activate'}
            onClick={() => void handleToggleStatus(m)}
          >
            <Power className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <AnimatedPage>
      <PageHeader
        title="Manager Management"
        description="Create property managers, control active status, and assign portfolio access."
        breadcrumbs={[{ label: 'Super Admin', to: '/admin/dashboard' }, { label: 'Managers' }]}
        actions={
          <Button variant="primary" onClick={openAdd}>
            <Plus className="h-4 w-4" /> Add Manager
          </Button>
        }
      />

      <DataTable
        data={managers}
        columns={columns}
        keyExtractor={(m) => m.id}
        searchPlaceholder="Search managers by name, code, city..."
        searchFilter={(m, q) =>
          m.name.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q) ||
          m.city.toLowerCase().includes(q)
        }
      />

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Manager' : 'Add Property Manager'}
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleSave}>Save Manager</Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Full Name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></FormField>
          <FormField label="Email" required><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Phone" required><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></FormField>
            <FormField label="City"><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></FormField>
          </div>
          <FormField label="Employee Code"><Input value={form.employeeCode} onChange={(e) => setForm({ ...form, employeeCode: e.target.value })} /></FormField>
        </form>
      </Modal>

      <Modal
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title={`Assign Properties — ${assignTarget?.name}`}
        description="Managers can only access and operate properties assigned to them."
        footer={
          <>
            <Button variant="outline" onClick={() => setAssignTarget(null)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => void handleAssignSave()}
            >
              Save Assignments
            </Button>
          </>
        }
      >
        <div className="space-y-2">
          {properties.map((p) => {
            const checked = selectedPropIds.includes(p.id)
            return (
              <label
                key={p.id}
                className="flex items-center justify-between rounded-lg border border-white/40 dark:border-white/10 bg-white/40 dark:bg-white/5 p-3 cursor-pointer hover:bg-white/70 dark:hover:bg-white/10 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setSelectedPropIds((prev) =>
                        prev.includes(p.id) ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                      )
                    }
                    className="h-4 w-4 rounded border-slate-300 text-[#0F766E] focus:ring-[#0F766E]"
                  />
                  <div>
                    <p className="text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-[#5C6B73]">{p.city} • {p.type}</p>
                  </div>
                </div>
                <StatusBadge status={p.status} />
              </label>
            )
          })}
        </div>
      </Modal>
    </AnimatedPage>
  )
}
