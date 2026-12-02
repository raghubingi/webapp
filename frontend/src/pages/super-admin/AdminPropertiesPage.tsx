import * as React from 'react'
import { Plus, Eye, Edit2, CheckCircle2, XCircle, Ban, Trash2, FileText } from 'lucide-react'
import { AnimatedPage } from '@/components/common/AnimatedPage'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/common/Button'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { StatusBadge, PropertyTypeBadge } from '@/components/common/StatusBadge'
import { Modal, ConfirmDialog } from '@/components/modals/Modal'
import { FormField, Input, Select } from '@/components/common/Input'
import { useAppStore } from '@/store/useAppStore'
import { useAuthStore } from '@/store/useAuthStore'
import { adminApi } from '@/services/api/adminApi'
import { ApiError } from '@/services/api/client'
import type { Property, PropertyStatus, PropertyTypeCode } from '@/types'
import { PROPERTY_TYPE_LIST } from '@/utils/propertyTypeConfig'
import { formatCurrency, formatDate } from '@/utils/formatters'
import { cn } from '@/utils/cn'
import { toast } from 'sonner'

const EMPTY_FORM = {
  name: '',
  type: 'PG' as PropertyTypeCode,
  ownerName: '',
  contactNumber: '',
  email: '',
  address: '',
  city: '',
  state: '',
  pinCode: '',
  totalBuildings: 1,
  totalFloors: 3,
  totalUnits: 12,
  status: 'Active' as PropertyStatus,
  monthlyRevenueTarget: 250000,
}

export function AdminPropertiesPage() {
  const {
    properties,
    buildings,
    managers,
    customers,
    subscriptions,
    plans,
    transactions,
    addProperty,
    updateProperty,
    updatePropertyStatus,
    deleteProperty,
  } = useAppStore()

  const [typeFilter, setTypeFilter] = React.useState<string>('ALL')
  const [statusFilter, setStatusFilter] = React.useState<string>('ALL')
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Property | null>(null)
  const [form, setForm] = React.useState(EMPTY_FORM)
  const [viewing, setViewing] = React.useState<Property | null>(null)
  const [detailTab, setDetailTab] = React.useState<string>('Overview')
  const [deleteTarget, setDeleteTarget] = React.useState<Property | null>(null)

  React.useEffect(() => {
    const token = useAuthStore.getState().accessToken
    if (!token) return
    let active = true
    Promise.allSettled([adminApi.getProperties(), adminApi.getManagers()]).then(([propsRes, mgrsRes]) => {
      if (!active) return
      useAppStore.setState((state) => ({
        properties: propsRes.status === 'fulfilled' ? propsRes.value : state.properties,
        managers: mgrsRes.status === 'fulfilled' ? mgrsRes.value : state.managers,
      }))
    })
    return () => {
      active = false
    }
  }, [])

  const filtered = React.useMemo(
    () =>
      properties.filter(
        (p) =>
          (typeFilter === 'ALL' || p.type === typeFilter) &&
          (statusFilter === 'ALL' || p.status === statusFilter)
      ),
    [properties, typeFilter, statusFilter]
  )

  const openAdd = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFormOpen(true)
  }

  const openEdit = (p: Property) => {
    setEditing(p)
    setForm({
      name: p.name,
      type: p.type,
      ownerName: p.ownerName,
      contactNumber: p.contactNumber,
      email: p.email,
      address: p.address,
      city: p.city,
      state: p.state,
      pinCode: p.pinCode,
      totalBuildings: p.totalBuildings,
      totalFloors: p.totalFloors,
      totalUnits: p.totalUnits,
      status: p.status,
      monthlyRevenueTarget: p.monthlyRevenueTarget,
    })
    setFormOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.ownerName.trim() || !form.city.trim()) {
      toast.error('Property Name, Owner Name, and City are required.')
      return
    }
    const token = useAuthStore.getState().accessToken
    if (token) {
      try {
        if (editing) {
          const updated = await adminApi.updateProperty(editing.id, form)
          useAppStore.setState((state) => ({
            properties: state.properties.map((p) => (p.id === editing.id ? updated : p)),
          }))
          toast.success(`Updated property "${updated.name}"`)
        } else {
          const created = await adminApi.createProperty(form)
          useAppStore.setState((state) => ({
            properties: [created, ...state.properties],
          }))
          toast.success(`Registered property "${created.name}"`)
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
      updateProperty(editing.id, form)
      toast.success(`Updated property "${form.name}"`)
    } else {
      addProperty({
        ...form,
        assignedManagerIds: [],
        amenities: ['24x7 Security', 'Power Backup', 'Wi-Fi'],
      })
      toast.success(`Registered property "${form.name}"`)
    }
    setFormOpen(false)
  }

  const handleStatusChange = async (
    p: Property,
    status: PropertyStatus,
    message: string,
    level: 'success' | 'warning' = 'success'
  ) => {
    const token = useAuthStore.getState().accessToken
    if (token) {
      try {
        const updated = await adminApi.updatePropertyStatus(p.id, status)
        useAppStore.setState((state) => ({
          properties: state.properties.map((item) => (item.id === p.id ? updated : item)),
        }))
        toast[level](message)
        return
      } catch (err) {
        if (err instanceof ApiError) {
          toast.error(err.message)
          return
        }
      }
    }
    updatePropertyStatus(p.id, status)
    toast[level](message)
  }

  const handleDelete = async (p: Property) => {
    const token = useAuthStore.getState().accessToken
    if (token) {
      try {
        await adminApi.deleteProperty(p.id)
        useAppStore.setState((state) => ({
          properties: state.properties.filter((item) => item.id !== p.id),
        }))
        toast.success(`Deleted "${p.name}"`)
        return
      } catch (err) {
        if (err instanceof ApiError) {
          toast.error(err.message)
          return
        }
      }
    }
    deleteProperty(p.id)
    toast.success(`Deleted "${p.name}"`)
  }

  const columns: Column<Property>[] = [
    {
      key: 'name',
      header: 'Property',
      sortable: true,
      sortValue: (p) => p.name,
      render: (p) => (
        <div>
          <p className="font-semibold text-[#0C1214] dark:text-white">{p.name}</p>
          <p className="text-xs text-[#5C6B73]">
            {p.city}, {p.state} • {p.ownerName}
          </p>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      sortable: true,
      sortValue: (p) => p.type,
      render: (p) => <PropertyTypeBadge type={p.type} />,
    },
    {
      key: 'scale',
      header: 'Structure',
      render: (p) => (
        <span className="text-xs text-[#5C6B73]">
          {p.totalBuildings} Bld • {p.totalFloors} Flr • <strong className="text-[#0C1214] dark:text-white">{p.totalUnits}</strong> Units
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (p) => p.status,
      render: (p) => <StatusBadge status={p.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (p) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            size="icon"
            variant="ghost"
            title="View Details"
            onClick={() => {
              setViewing(p)
              setDetailTab('Overview')
            }}
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="ghost" title="Edit Property" onClick={() => openEdit(p)}>
            <Edit2 className="h-4 w-4" />
          </Button>
          {p.status === 'Pending Approval' && (
            <>
              <Button
                size="icon"
                variant="ghost"
                title="Approve"
                className="text-[#16A34A]"
                onClick={() => void handleStatusChange(p, 'Active', `Approved ${p.name}`)}
              >
                <CheckCircle2 className="h-4 w-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                title="Reject"
                className="text-[#DC2626]"
                onClick={() => void handleStatusChange(p, 'Rejected', `Rejected ${p.name}`, 'warning')}
              >
                <XCircle className="h-4 w-4" />
              </Button>
            </>
          )}
          {p.status === 'Active' && (
            <Button
              size="icon"
              variant="ghost"
              title="Suspend"
              className="text-amber-600"
              onClick={() => void handleStatusChange(p, 'Suspended', `Suspended ${p.name}`, 'warning')}
            >
              <Ban className="h-4 w-4" />
            </Button>
          )}
          {p.status === 'Suspended' && (
            <Button
              size="icon"
              variant="ghost"
              title="Re-activate"
              className="text-[#16A34A]"
              onClick={() => void handleStatusChange(p, 'Active', `Activated ${p.name}`)}
            >
              <CheckCircle2 className="h-4 w-4" />
            </Button>
          )}
          <Button
            size="icon"
            variant="ghost"
            title="Delete"
            className="text-[#DC2626]"
            onClick={() => setDeleteTarget(p)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ]

  const detailTabs = ['Overview', 'Buildings', 'Managers', 'Customers', 'Subscription', 'Transactions', 'Documents']

  return (
    <AnimatedPage>
      <PageHeader
        title="Property Management"
        description="Register, approve, suspend, and inspect all properties across every supported property vertical."
        breadcrumbs={[{ label: 'Super Admin', to: '/admin/dashboard' }, { label: 'Properties' }]}
        actions={
          <Button variant="primary" onClick={openAdd}>
            <Plus className="h-4 w-4" /> Add Property
          </Button>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        keyExtractor={(p) => p.id}
        searchPlaceholder="Search by property name, owner, city..."
        searchFilter={(p, q) =>
          p.name.toLowerCase().includes(q) ||
          p.ownerName.toLowerCase().includes(q) ||
          p.city.toLowerCase().includes(q)
        }
        toolbarExtra={
          <>
            <Select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-44 py-1.5 text-xs"
            >
              <option value="ALL">All Property Types</option>
              {PROPERTY_TYPE_LIST.map((pt) => (
                <option key={pt.code} value={pt.code}>
                  {pt.name}
                </option>
              ))}
            </Select>
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-40 py-1.5 text-xs"
            >
              <option value="ALL">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Pending Approval">Pending Approval</option>
              <option value="Suspended">Suspended</option>
              <option value="Rejected">Rejected</option>
            </Select>
          </>
        }
      />

      {/* Add/Edit Property Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Property' : 'Register New Property'}
        description="Complete property details for centralized platform onboarding."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSave}>
              {editing ? 'Save Changes' : 'Create Property'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Property Name" required>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Horizon Luxury PG" />
          </FormField>
          <FormField label="Property Type" required>
            <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as PropertyTypeCode })}>
              {PROPERTY_TYPE_LIST.map((pt) => (
                <option key={pt.code} value={pt.code}>{pt.name}</option>
              ))}
            </Select>
          </FormField>
          <FormField label="Owner Name" required>
            <Input value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} />
          </FormField>
          <FormField label="Contact Number" required>
            <Input value={form.contactNumber} onChange={(e) => setForm({ ...form, contactNumber: e.target.value })} placeholder="+91 98..." />
          </FormField>
          <FormField label="Owner Email" required>
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </FormField>
          <FormField label="Status">
            <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as PropertyStatus })}>
              <option value="Active">Active</option>
              <option value="Pending Approval">Pending Approval</option>
              <option value="Suspended">Suspended</option>
              <option value="Rejected">Rejected</option>
            </Select>
          </FormField>
          <FormField label="Street Address" className="sm:col-span-2">
            <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </FormField>
          <FormField label="City" required>
            <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="State">
              <Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
            </FormField>
            <FormField label="PIN Code">
              <Input value={form.pinCode} onChange={(e) => setForm({ ...form, pinCode: e.target.value })} />
            </FormField>
          </div>
          <div className="grid grid-cols-3 gap-3 sm:col-span-2">
            <FormField label="Buildings">
              <Input type="number" min={1} value={form.totalBuildings} onChange={(e) => setForm({ ...form, totalBuildings: Number(e.target.value) })} />
            </FormField>
            <FormField label="Floors">
              <Input type="number" min={1} value={form.totalFloors} onChange={(e) => setForm({ ...form, totalFloors: Number(e.target.value) })} />
            </FormField>
            <FormField label="Rooms / Units">
              <Input type="number" min={1} value={form.totalUnits} onChange={(e) => setForm({ ...form, totalUnits: Number(e.target.value) })} />
            </FormField>
          </div>
        </form>
      </Modal>

      {/* Property Details Modal with 7 Required Tabs */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.name ?? 'Property Details'}
        description={viewing ? `${viewing.address}, ${viewing.city}, ${viewing.state} - ${viewing.pinCode}` : ''}
        size="xl"
      >
        {viewing && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-1.5 border-b border-[#E5E3DC] dark:border-slate-800 pb-3">
              {detailTabs.map((t) => (
                <button
                  key={t}
                  onClick={() => setDetailTab(t)}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                    detailTab === t
                      ? 'bg-[#0C1214] dark:bg-[#0F766E] text-white'
                      : 'text-[#5C6B73] dark:text-slate-300 hover:bg-white/60 dark:hover:bg-white/10'
                  )}
                >
                  {t}
                </button>
              ))}
            </div>

            {detailTab === 'Overview' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                <div><p className="text-xs text-[#5C6B73]">Property Type</p><div className="mt-1"><PropertyTypeBadge type={viewing.type} /></div></div>
                <div><p className="text-xs text-[#5C6B73]">Status</p><div className="mt-1"><StatusBadge status={viewing.status} /></div></div>
                <div><p className="text-xs text-[#5C6B73]">Owner</p><p className="font-semibold">{viewing.ownerName}</p></div>
                <div><p className="text-xs text-[#5C6B73]">Contact</p><p>{viewing.contactNumber}</p></div>
                <div><p className="text-xs text-[#5C6B73]">Email</p><p>{viewing.email}</p></div>
                <div><p className="text-xs text-[#5C6B73]">Registered On</p><p>{formatDate(viewing.createdAt)}</p></div>
                <div><p className="text-xs text-[#5C6B73]">Buildings / Floors / Units</p><p className="font-semibold">{viewing.totalBuildings} / {viewing.totalFloors} / {viewing.totalUnits}</p></div>
                <div><p className="text-xs text-[#5C6B73]">Monthly Target</p><p className="font-semibold">{formatCurrency(viewing.monthlyRevenueTarget)}</p></div>
              </div>
            )}

            {detailTab === 'Buildings' && (
              <div className="space-y-2">
                {buildings.filter((b) => b.propertyId === viewing.id).map((b) => (
                  <div key={b.id} className="flex items-center justify-between rounded-lg border border-[#E5E3DC] p-3 text-sm">
                    <div>
                      <p className="font-semibold">{b.name} <span className="text-xs text-[#5C6B73]">({b.code})</span></p>
                      <p className="text-xs text-[#5C6B73]">{b.totalFloors} Floors • {b.totalUnits} Units</p>
                    </div>
                    <StatusBadge status={b.status} />
                  </div>
                ))}
                {buildings.filter((b) => b.propertyId === viewing.id).length === 0 && (
                  <p className="text-xs text-[#5C6B73] py-4">No buildings configured yet for this property.</p>
                )}
              </div>
            )}

            {detailTab === 'Managers' && (
              <div className="space-y-2">
                {managers.filter((m) => m.assignedPropertyIds.includes(viewing.id)).map((m) => (
                  <div key={m.id} className="flex items-center justify-between rounded-lg border border-[#E5E3DC] p-3 text-sm">
                    <div>
                      <p className="font-semibold">{m.name}</p>
                      <p className="text-xs text-[#5C6B73]">{m.email} • {m.phone}</p>
                    </div>
                    <StatusBadge status={m.status} />
                  </div>
                ))}
                {managers.filter((m) => m.assignedPropertyIds.includes(viewing.id)).length === 0 && (
                  <p className="text-xs text-[#5C6B73] py-4">No managers assigned yet.</p>
                )}
              </div>
            )}

            {detailTab === 'Customers' && (
              <div className="space-y-2">
                {customers.filter((c) => c.propertyId === viewing.id).map((c) => (
                  <div key={c.id} className="flex items-center justify-between rounded-lg border border-[#E5E3DC] p-3 text-sm">
                    <div>
                      <p className="font-semibold">{c.fullName}</p>
                      <p className="text-xs text-[#5C6B73]">{c.phone} • Rent: {formatCurrency(c.monthlyRent)}/mo</p>
                    </div>
                    <StatusBadge status={c.status} />
                  </div>
                ))}
                {customers.filter((c) => c.propertyId === viewing.id).length === 0 && (
                  <p className="text-xs text-[#5C6B73] py-4">No active customers in this property.</p>
                )}
              </div>
            )}

            {detailTab === 'Subscription' && (
              <div>
                {subscriptions.filter((s) => s.propertyId === viewing.id).map((s) => {
                  const plan = plans.find((pl) => pl.id === s.planId)
                  return (
                    <div key={s.id} className="rounded-lg border border-[#E5E3DC] p-4 flex items-center justify-between">
                      <div>
                        <p className="font-bold text-[#0C1214]">{plan?.name ?? s.planId} ({s.billingCycle})</p>
                        <p className="text-xs text-[#5C6B73] mt-1">
                          Valid: {formatDate(s.startDate)} → {formatDate(s.endDate)} • Amount: {formatCurrency(s.amount)}
                        </p>
                      </div>
                      <StatusBadge status={s.status} />
                    </div>
                  )
                })}
              </div>
            )}

            {detailTab === 'Transactions' && (
              <div className="space-y-2">
                {transactions.filter((t) => t.propertyId === viewing.id).map((t) => (
                  <div key={t.id} className="flex items-center justify-between rounded-lg border border-[#E5E3DC] p-3 text-sm">
                    <div>
                      <p className="font-semibold">{t.payerName} • {t.type}</p>
                      <p className="text-xs text-[#5C6B73]">{t.receiptNumber} • {formatDate(t.paidAt)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-[#0C1214]">{formatCurrency(t.amount)}</p>
                      <StatusBadge status={t.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {detailTab === 'Documents' && (
              <div className="space-y-2">
                {viewing.documents.map((d) => (
                  <div key={d.id} className="flex items-center justify-between rounded-lg border border-[#E5E3DC] p-3 text-sm">
                    <div className="flex items-center gap-2.5">
                      <FileText className="h-4 w-4 text-[#0F766E]" />
                      <div>
                        <p className="font-medium">{d.name}</p>
                        <p className="text-xs text-[#5C6B73]">{d.type} • {d.size} • Uploaded {formatDate(d.uploadedAt)}</p>
                      </div>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => toast.info(`Previewing demo document: ${d.name}`)}>
                      Preview
                    </Button>
                  </div>
                ))}
                {viewing.documents.length === 0 && (
                  <p className="text-xs text-[#5C6B73] py-4">No compliance documents uploaded.</p>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Property"
        message={`Are you sure you want to remove "${deleteTarget?.name}" from demo storage?`}
        confirmLabel="Delete Property"
        onConfirm={() => {
          if (deleteTarget) {
            void handleDelete(deleteTarget)
          }
        }}
      />
    </AnimatedPage>
  )
}
