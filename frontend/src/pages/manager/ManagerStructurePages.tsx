import * as React from 'react'
import { Plus, Edit2, Trash2, BedDouble, Building2, Info } from 'lucide-react'
import { AnimatedPage } from '@/components/common/AnimatedPage'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/common/Button'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { StatusBadge, PropertyTypeBadge } from '@/components/common/StatusBadge'
import { Modal } from '@/components/modals/Modal'
import { FormField, Input, Select } from '@/components/common/Input'
import { useAppStore } from '@/store/useAppStore'
import { useAuthStore } from '@/store/useAuthStore'
import { managerApi } from '@/services/api/managerApi'
import type { Building, Floor, OccupancyStatus, PropertyTypeCode, RoomUnit } from '@/types'
import { getPropertyTypeConfig, PROPERTY_TYPE_LIST } from '@/utils/propertyTypeConfig'
import { formatCurrency } from '@/utils/formatters'
import { toast } from 'sonner'

function useAssignedPropertyIds() {
  const { currentUser } = useAuthStore()
  return currentUser?.assignedPropertyIds ?? ['PROP-001', 'PROP-002', 'PROP-005']
}

export function ManagerPropertiesPage() {
  const assignedIds = useAssignedPropertyIds()
  const { currentUser, updateCurrentUser } = useAuthStore()
  const { properties, buildings, units, customers, addProperty } = useAppStore()
  const myProps = properties.filter((p) => assignedIds.includes(p.id))

  const [openAdd, setOpenAdd] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [propForm, setPropForm] = React.useState({
    name: '',
    type: 'PG' as PropertyTypeCode,
    ownerName: currentUser?.name ?? '',
    contactNumber: currentUser?.phone ?? '+91 98000 00000',
    email: currentUser?.email ?? 'owner@propmaster.demo',
    address: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    pinCode: '560001',
    monthlyRevenueTarget: 150000,
  })

  const handleRequestProperty = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!propForm.name.trim() || !propForm.address.trim()) {
      return toast.error('Property name and address are required.')
    }
    const token = useAuthStore.getState().accessToken
    if (token) {
      setSaving(true)
      try {
        const created = await managerApi.createProperty({
          ...propForm,
          assignedManagerIds: currentUser?.managerId ? [currentUser.managerId] : [],
        })
        useAppStore.setState((state) => ({
          properties: [created, ...state.properties],
        }))
        if (!assignedIds.includes(created.id)) {
          updateCurrentUser({ assignedPropertyIds: [...assignedIds, created.id] })
        }
        toast.success(`Submitted "${created.name}" (${created.status})`)
        setOpenAdd(false)
        setPropForm((f) => ({ ...f, name: '', address: '' }))
        return
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to submit property')
        return
      } finally {
        setSaving(false)
      }
    }

    const created = addProperty(
      {
        ...propForm,
        totalBuildings: 1,
        totalFloors: 1,
        totalUnits: 0,
        status: 'Pending Approval',
        assignedManagerIds: currentUser?.managerId ? [currentUser.managerId] : [],
        amenities: getPropertyTypeConfig(propForm.type).defaultAmenities.slice(0, 4),
      },
      currentUser?.name ?? 'Property Manager'
    )
    if (!assignedIds.includes(created.id)) {
      updateCurrentUser({ assignedPropertyIds: [...assignedIds, created.id] })
    }
    toast.success(`Submitted "${created.name}" for Super Admin approval`)
    setOpenAdd(false)
    setPropForm((f) => ({ ...f, name: '', address: '' }))
  }

  React.useEffect(() => {
    const token = useAuthStore.getState().accessToken
    if (!token) return
    let active = true
    Promise.allSettled([
      managerApi.getProperties(),
      managerApi.getBuildings(),
      managerApi.getUnits(),
      managerApi.getCustomers(),
    ]).then(([propsRes, bldsRes, unitsRes, custsRes]) => {
      if (!active) return
      useAppStore.setState((state) => ({
        properties: propsRes.status === 'fulfilled' ? propsRes.value : state.properties,
        buildings: bldsRes.status === 'fulfilled' ? bldsRes.value : state.buildings,
        units: unitsRes.status === 'fulfilled' ? unitsRes.value : state.units,
        customers: custsRes.status === 'fulfilled' ? custsRes.value : state.customers,
      }))
    })
    return () => {
      active = false
    }
  }, [])

  return (
    <AnimatedPage>
      <PageHeader
        title="My Assigned Properties"
        description="View property hierarchy, live occupancy, or submit a new property for Super Admin approval."
        breadcrumbs={[{ label: 'Manager', to: '/manager/dashboard' }, { label: 'My Properties' }]}
        actions={
          <Button variant="accent" onClick={() => setOpenAdd(true)}>
            <Plus className="h-4 w-4" /> Request New Property
          </Button>
        }
      />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {myProps.map((p) => {
          const cfg = getPropertyTypeConfig(p.type)
          const pBlds = buildings.filter((b) => b.propertyId === p.id).length
          const pUnits = units.filter((u) => u.propertyId === p.id)
          const pCusts = customers.filter((c) => c.propertyId === p.id && c.status === 'Active').length
          return (
            <div key={p.id} className="rounded-xl border border-white/40 dark:border-white/10 bg-white/65 dark:bg-obsidian-900/55 backdrop-blur-xl p-5 shadow-card space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#0C1214] dark:text-white">{p.name}</h3>
                  <p className="text-xs text-[#5C6B73] mt-0.5">{p.address}, {p.city}</p>
                </div>
                <StatusBadge status={p.status} />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <PropertyTypeBadge type={p.type} />
                <span className="text-[11px] text-[#5C6B73]">Hierarchy: {cfg.hierarchy.join(' → ')}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 rounded-lg bg-white/50 dark:bg-white/5 border border-white/40 dark:border-white/10 backdrop-blur-md p-3 text-center text-xs">
                <div><p className="font-bold">{pBlds}</p><p className="text-[10px] text-[#5C6B73]">{cfg.buildingPlural}</p></div>
                <div><p className="font-bold">{pUnits.length}</p><p className="text-[10px] text-[#5C6B73]">{cfg.unitPlural}</p></div>
                <div><p className="font-bold">{pCusts}</p><p className="text-[10px] text-[#5C6B73]">{cfg.residentPlural}</p></div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {p.amenities.slice(0, 4).map((a) => (
                  <span key={a} className="rounded bg-white/50 dark:bg-white/5 border border-white/40 dark:border-white/10 px-2 py-0.5 text-[10px] text-[#5C6B73] dark:text-slate-300">{a}</span>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      <Modal
        open={openAdd}
        onClose={() => setOpenAdd(false)}
        title="Request / Add New Property"
        description="Submitted properties start in Pending Approval until Super Admin approves them."
        footer={
          <>
            <Button variant="outline" onClick={() => setOpenAdd(false)}>Cancel</Button>
            <Button variant="accent" onClick={handleRequestProperty} disabled={saving}>
              {saving ? 'Submitting...' : 'Submit for Approval'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleRequestProperty} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Property Name" required>
              <Input value={propForm.name} onChange={(e) => setPropForm({ ...propForm, name: e.target.value })} placeholder="e.g. Skyline Co-Living" />
            </FormField>
            <FormField label="Property Type" required>
              <Select value={propForm.type} onChange={(e) => setPropForm({ ...propForm, type: e.target.value as PropertyTypeCode })}>
                {PROPERTY_TYPE_LIST.map((pt) => (
                  <option key={pt.code} value={pt.code}>{pt.name}</option>
                ))}
              </Select>
            </FormField>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Owner Name" required>
              <Input value={propForm.ownerName} onChange={(e) => setPropForm({ ...propForm, ownerName: e.target.value })} />
            </FormField>
            <FormField label="Contact Number" required>
              <Input value={propForm.contactNumber} onChange={(e) => setPropForm({ ...propForm, contactNumber: e.target.value })} />
            </FormField>
          </div>
          <FormField label="Street Address" required>
            <Input value={propForm.address} onChange={(e) => setPropForm({ ...propForm, address: e.target.value })} placeholder="123 MG Road" />
          </FormField>
          <div className="grid grid-cols-3 gap-3">
            <FormField label="City" required>
              <Input value={propForm.city} onChange={(e) => setPropForm({ ...propForm, city: e.target.value })} />
            </FormField>
            <FormField label="State" required>
              <Input value={propForm.state} onChange={(e) => setPropForm({ ...propForm, state: e.target.value })} />
            </FormField>
            <FormField label="PIN Code" required>
              <Input value={propForm.pinCode} onChange={(e) => setPropForm({ ...propForm, pinCode: e.target.value })} />
            </FormField>
          </div>
        </form>
      </Modal>
    </AnimatedPage>
  )
}

export function ManagerBuildingsPage() {
  const assignedIds = useAssignedPropertyIds()
  const { properties, buildings, addBuilding, updateBuilding, deleteBuilding } = useAppStore()
  const myProps = properties.filter((p) => assignedIds.includes(p.id))
  const [selectedPropId, setSelectedPropId] = React.useState<string>('ALL')
  const [open, setOpen] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [editing, setEditing] = React.useState<Building | null>(null)
  const [form, setForm] = React.useState({
    propertyId: myProps[0]?.id ?? 'PROP-001',
    name: '',
    code: '',
    totalFloors: 3,
    totalUnits: 12,
    addressNote: '',
  })

  React.useEffect(() => {
    const token = useAuthStore.getState().accessToken
    if (!token) return
    let active = true
    Promise.allSettled([managerApi.getProperties(), managerApi.getBuildings()]).then(([propsRes, bldsRes]) => {
      if (!active) return
      useAppStore.setState((state) => ({
        properties: propsRes.status === 'fulfilled' ? propsRes.value : state.properties,
        buildings: bldsRes.status === 'fulfilled' ? bldsRes.value : state.buildings,
      }))
    })
    return () => {
      active = false
    }
  }, [])

  const filtered = buildings.filter(
    (b) => assignedIds.includes(b.propertyId) && (selectedPropId === 'ALL' || b.propertyId === selectedPropId)
  )

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) return toast.error('Building name is required.')

    if (useAuthStore.getState().accessToken) {
      setSaving(true)
      try {
        if (editing) {
          const updated = await managerApi.updateBuilding(editing.id, {
            name: form.name,
            code: form.code,
            totalFloors: form.totalFloors,
            totalUnits: form.totalUnits,
            addressNote: form.addressNote,
          })
          useAppStore.setState((s) => ({
            buildings: s.buildings.map((b) => (b.id === editing.id ? updated : b)),
          }))
          toast.success('Building updated')
        } else {
          const created = await managerApi.createBuilding({ ...form, status: 'Active' })
          useAppStore.setState((s) => ({ buildings: [...s.buildings, created] }))
          toast.success(`Added ${form.name}`)
        }
        setOpen(false)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to save building.')
      } finally {
        setSaving(false)
      }
      return
    }

    if (editing) {
      updateBuilding(editing.id, form)
      toast.success('Building updated')
    } else {
      addBuilding({ ...form, status: 'Active' })
      toast.success(`Added ${form.name}`)
    }
    setOpen(false)
  }

  const handleDelete = async (id: string) => {
    if (useAuthStore.getState().accessToken) {
      try {
        await managerApi.deleteBuilding(id)
        useAppStore.setState((s) => ({
          buildings: s.buildings.filter((b) => b.id !== id),
        }))
        toast.success('Building deleted')
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to delete building.')
      }
      return
    }
    deleteBuilding(id)
    toast.success('Building deleted')
  }

  const columns: Column<Building>[] = [
    {
      key: 'name',
      header: 'Building / Block',
      render: (b) => (
        <div className="flex items-center gap-2.5">
          <Building2 className="h-4 w-4 text-[#0F766E]" />
          <div>
            <p className="font-semibold">{b.name}</p>
            <p className="text-xs text-[#5C6B73]">Code: {b.code}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'prop',
      header: 'Property',
      render: (b) => <span className="text-xs font-medium">{properties.find((p) => p.id === b.propertyId)?.name}</span>,
    },
    { key: 'floors', header: 'Floors', render: (b) => <span>{b.totalFloors}</span> },
    { key: 'units', header: 'Units', render: (b) => <span className="font-semibold">{b.totalUnits}</span> },
    { key: 'status', header: 'Status', render: (b) => <StatusBadge status={b.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (b) => (
        <div className="flex items-center gap-1">
          <Button
            size="icon"
            variant="ghost"
            onClick={() => {
              setEditing(b)
              setForm({
                propertyId: b.propertyId,
                name: b.name,
                code: b.code,
                totalFloors: b.totalFloors,
                totalUnits: b.totalUnits,
                addressNote: b.addressNote ?? '',
              })
              setOpen(true)
            }}
          >
            <Edit2 className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="text-[#DC2626]"
            onClick={() => void handleDelete(b.id)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <AnimatedPage>
      <PageHeader
        title="Building / Block Management"
        description="Manage buildings, wings, or community blocks inside your assigned properties."
        breadcrumbs={[{ label: 'Manager', to: '/manager/dashboard' }, { label: 'Buildings' }]}
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setEditing(null)
              setForm({ propertyId: myProps[0]?.id ?? 'PROP-001', name: '', code: '', totalFloors: 3, totalUnits: 12, addressNote: '' })
              setOpen(true)
            }}
          >
            <Plus className="h-4 w-4" /> Add Building
          </Button>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        keyExtractor={(b) => b.id}
        searchPlaceholder="Search buildings..."
        searchFilter={(b, q) => b.name.toLowerCase().includes(q) || b.code.toLowerCase().includes(q)}
        toolbarExtra={
          <Select value={selectedPropId} onChange={(e) => setSelectedPropId(e.target.value)} className="w-56 py-1.5 text-xs">
            <option value="ALL">All Assigned Properties</option>
            {myProps.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </Select>
        }
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit Building' : 'Add Building / Block'}
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save Building'}</Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Property" required>
            <Select value={form.propertyId} onChange={(e) => setForm({ ...form, propertyId: e.target.value })}>
              {myProps.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Building / Block Name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Block C" /></FormField>
            <FormField label="Short Code"><Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="UN-C" /></FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Total Floors"><Input type="number" min={1} value={form.totalFloors} onChange={(e) => setForm({ ...form, totalFloors: Number(e.target.value) })} /></FormField>
            <FormField label="Planned Units"><Input type="number" min={1} value={form.totalUnits} onChange={(e) => setForm({ ...form, totalUnits: Number(e.target.value) })} /></FormField>
          </div>
        </form>
      </Modal>
    </AnimatedPage>
  )
}

export function ManagerFloorsPage() {
  const assignedIds = useAssignedPropertyIds()
  const { properties, buildings, floors, addFloor, deleteFloor } = useAppStore()
  const myBuildings = buildings.filter((b) => assignedIds.includes(b.propertyId))
  const myFloors = floors.filter((f) => assignedIds.includes(f.propertyId))

  const [open, setOpen] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [form, setForm] = React.useState({
    buildingId: myBuildings[0]?.id ?? '',
    floorNumber: 1,
    name: '1st Floor',
    totalUnits: 4,
  })

  React.useEffect(() => {
    const token = useAuthStore.getState().accessToken
    if (!token) return
    let active = true
    Promise.allSettled([
      managerApi.getProperties(),
      managerApi.getBuildings(),
      managerApi.getFloors(),
    ]).then(([propsRes, bldsRes, floorsRes]) => {
      if (!active) return
      useAppStore.setState((state) => ({
        properties: propsRes.status === 'fulfilled' ? propsRes.value : state.properties,
        buildings: bldsRes.status === 'fulfilled' ? bldsRes.value : state.buildings,
        floors: floorsRes.status === 'fulfilled' ? floorsRes.value : state.floors,
      }))
    })
    return () => {
      active = false
    }
  }, [])

  React.useEffect(() => {
    if (!form.buildingId && myBuildings[0]?.id) {
      setForm((f) => ({ ...f, buildingId: myBuildings[0].id }))
    }
  }, [form.buildingId, myBuildings])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    const bld = buildings.find((b) => b.id === form.buildingId)
    if (!bld) return toast.error('Select a building')

    if (useAuthStore.getState().accessToken) {
      setSaving(true)
      try {
        const created = await managerApi.createFloor({
          propertyId: bld.propertyId,
          buildingId: bld.id,
          floorNumber: form.floorNumber,
          name: form.name,
          totalUnits: form.totalUnits,
          status: 'Active',
        })
        useAppStore.setState((s) => ({ floors: [...s.floors, created] }))
        toast.success(`Added ${form.name}`)
        setOpen(false)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to create floor.')
      } finally {
        setSaving(false)
      }
      return
    }

    addFloor({
      propertyId: bld.propertyId,
      buildingId: bld.id,
      floorNumber: form.floorNumber,
      name: form.name,
      totalUnits: form.totalUnits,
      status: 'Active',
    })
    toast.success(`Added ${form.name}`)
    setOpen(false)
  }

  const handleDeleteFloor = async (id: string) => {
    if (useAuthStore.getState().accessToken) {
      try {
        await managerApi.deleteFloor(id)
        useAppStore.setState((s) => ({
          floors: s.floors.filter((f) => f.id !== id),
        }))
        toast.success('Floor deleted')
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to delete floor.')
      }
      return
    }
    deleteFloor(id)
    toast.success('Floor deleted')
  }

  const columns: Column<Floor>[] = [
    { key: 'name', header: 'Floor Name', render: (f) => <span className="font-semibold">{f.name} (Level {f.floorNumber})</span> },
    { key: 'bld', header: 'Building', render: (f) => <span className="text-xs">{buildings.find((b) => b.id === f.buildingId)?.name}</span> },
    { key: 'prop', header: 'Property', render: (f) => <span className="text-xs text-[#5C6B73]">{properties.find((p) => p.id === f.propertyId)?.name}</span> },
    { key: 'units', header: 'Units', render: (f) => <span className="font-semibold">{f.totalUnits}</span> },
    { key: 'status', header: 'Status', render: (f) => <StatusBadge status={f.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (f) => (
        <Button size="icon" variant="ghost" className="text-[#DC2626]" onClick={() => void handleDeleteFloor(f.id)}>
          <Trash2 className="h-4 w-4" />
        </Button>
      ),
    },
  ]

  return (
    <AnimatedPage>
      <PageHeader
        title="Floor Management"
        description="Organize floors across your assigned buildings and towers."
        breadcrumbs={[{ label: 'Manager', to: '/manager/dashboard' }, { label: 'Floors' }]}
        actions={
          <Button variant="primary" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Add Floor
          </Button>
        }
      />

      <DataTable
        data={myFloors}
        columns={columns}
        keyExtractor={(f) => f.id}
        searchPlaceholder="Search floors..."
        searchFilter={(f, q) => f.name.toLowerCase().includes(q)}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add Floor"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleSave} disabled={saving}>{saving ? 'Creating...' : 'Create Floor'}</Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Building" required>
            <Select value={form.buildingId} onChange={(e) => setForm({ ...form, buildingId: e.target.value })}>
              {myBuildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({properties.find((p) => p.id === b.propertyId)?.name})
                </option>
              ))}
            </Select>
          </FormField>
          <div className="grid grid-cols-3 gap-3">
            <FormField label="Floor #"><Input type="number" value={form.floorNumber} onChange={(e) => setForm({ ...form, floorNumber: Number(e.target.value) })} /></FormField>
            <FormField label="Floor Label"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></FormField>
            <FormField label="Units"><Input type="number" min={1} value={form.totalUnits} onChange={(e) => setForm({ ...form, totalUnits: Number(e.target.value) })} /></FormField>
          </div>
        </form>
      </Modal>
    </AnimatedPage>
  )
}

export function ManagerRoomsPage() {
  const assignedIds = useAssignedPropertyIds()
  const { properties, buildings, floors, units, addUnit, updateUnit, deleteUnit } = useAppStore()
  const myProps = properties.filter((p) => assignedIds.includes(p.id))
  const [selectedPropId, setSelectedPropId] = React.useState<string>(myProps[0]?.id ?? 'PROP-001')
  const activeProp = properties.find((p) => p.id === selectedPropId)
  const cfg = getPropertyTypeConfig(activeProp?.type)

  const filteredUnits = units.filter((u) => u.propertyId === selectedPropId)
  const propBuildings = buildings.filter((b) => b.propertyId === selectedPropId)
  const propFloors = floors.filter((f) => f.propertyId === selectedPropId)

  const [open, setOpen] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [form, setForm] = React.useState({
    buildingId: propBuildings[0]?.id ?? '',
    floorId: propFloors[0]?.id ?? '',
    unitNumber: '',
    meterNumber: '',
    loadLimit: 300,
    category: '2-Sharing AC',
    areaSqFt: 300,
    monthlyRent: 14000,
    depositAmount: 28000,
    maintenanceCharge: 0,
    bedCount: 2,
  })

  React.useEffect(() => {
    const token = useAuthStore.getState().accessToken
    if (!token) return
    let active = true
    Promise.allSettled([
      managerApi.getProperties(),
      managerApi.getBuildings(),
      managerApi.getFloors(),
      managerApi.getUnits(),
    ]).then(([propsRes, bldsRes, floorsRes, unitsRes]) => {
      if (!active) return
      useAppStore.setState((state) => ({
        properties: propsRes.status === 'fulfilled' ? propsRes.value : state.properties,
        buildings: bldsRes.status === 'fulfilled' ? bldsRes.value : state.buildings,
        floors: floorsRes.status === 'fulfilled' ? floorsRes.value : state.floors,
        units: unitsRes.status === 'fulfilled' ? unitsRes.value : state.units,
      }))
    })
    return () => {
      active = false
    }
  }, [])

  React.useEffect(() => {
    setForm((f) => ({
      ...f,
      buildingId: propBuildings[0]?.id ?? '',
      floorId: propFloors[0]?.id ?? '',
      category: cfg.supportsBeds ? '2-Sharing AC' : cfg.supportsLeaseDetails ? '2 BHK / Office Suite' : 'Standard',
    }))
  }, [selectedPropId])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.unitNumber.trim()) return toast.error(`${cfg.unitLabel} number is required.`)
    const meterNum = form.meterNumber.trim() || `MTR-${form.unitNumber.replace(/\s+/g, '')}`

    if (useAuthStore.getState().accessToken) {
      setSaving(true)
      try {
        const bedsPayload = cfg.supportsBeds
          ? Array.from({ length: Math.max(1, form.bedCount) }, (_, idx) => ({
              bedNumber: `Bed B${idx + 1}`,
              status: 'Available' as const,
              monthlyRent: form.monthlyRent,
            }))
          : []
        const created = await managerApi.createUnit({
          propertyId: selectedPropId,
          buildingId: form.buildingId || propBuildings[0]?.id || '',
          floorId: form.floorId || propFloors[0]?.id || '',
          unitNumber: form.unitNumber,
          meterNumber: meterNum,
          loadLimit: form.loadLimit,
          category: form.category,
          areaSqFt: form.areaSqFt,
          monthlyRent: form.monthlyRent,
          depositAmount: form.depositAmount,
          maintenanceCharge: cfg.supportsMaintenanceCharges ? form.maintenanceCharge : undefined,
          status: 'Available',
          beds: bedsPayload,
        })
        useAppStore.setState((s) => ({ units: [...s.units, created] }))
        toast.success(`Added ${cfg.unitLabel} ${form.unitNumber}`)
        setOpen(false)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : `Failed to create ${cfg.unitLabel.toLowerCase()}.`)
      } finally {
        setSaving(false)
      }
      return
    }

    const beds = cfg.supportsBeds
      ? Array.from({ length: Math.max(1, form.bedCount) }, (_, idx) => ({
          id: `BED-${Date.now()}-${idx + 1}`,
          bedNumber: `Bed B${idx + 1}`,
          status: 'Available' as const,
          monthlyRent: form.monthlyRent,
        }))
      : []

    addUnit({
      propertyId: selectedPropId,
      buildingId: form.buildingId || propBuildings[0]?.id || '',
      floorId: form.floorId || propFloors[0]?.id || '',
      unitNumber: form.unitNumber,
      meterNumber: meterNum,
      loadLimit: form.loadLimit,
      category: form.category,
      areaSqFt: form.areaSqFt,
      monthlyRent: form.monthlyRent,
      depositAmount: form.depositAmount,
      maintenanceCharge: cfg.supportsMaintenanceCharges ? form.maintenanceCharge : undefined,
      status: 'Available',
      beds,
      amenities: cfg.defaultAmenities.slice(0, 3),
    })
    toast.success(`Added ${cfg.unitLabel} ${form.unitNumber}`)
    setOpen(false)
  }

  const handleStatusChange = async (u: RoomUnit, nextStatus: OccupancyStatus) => {
    if (useAuthStore.getState().accessToken) {
      try {
        const updated = await managerApi.updateUnit(u.id, { status: nextStatus })
        useAppStore.setState((s) => ({
          units: s.units.map((x) => (x.id === u.id ? updated : x)),
        }))
        toast.success(`${u.unitNumber} marked ${nextStatus}`)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to update unit status.')
      }
      return
    }
    updateUnit(u.id, { status: nextStatus })
    toast.success(`${u.unitNumber} marked ${nextStatus}`)
  }

  const handleDeleteUnit = async (id: string) => {
    if (useAuthStore.getState().accessToken) {
      try {
        await managerApi.deleteUnit(id)
        useAppStore.setState((s) => ({
          units: s.units.filter((u) => u.id !== id),
        }))
        toast.success('Unit deleted')
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to delete unit.')
      }
      return
    }
    deleteUnit(id)
    toast.success('Unit deleted')
  }

  const columns: Column<RoomUnit>[] = [
    {
      key: 'unit',
      header: cfg.unitLabel,
      sortable: true,
      sortValue: (u) => u.unitNumber,
      render: (u) => (
        <div>
          <p className="font-semibold">{u.unitNumber}</p>
          <p className="text-xs text-[#5C6B73]">
            {u.category} • {u.areaSqFt} sq.ft{u.meterNumber ? ` • Meter: ${u.meterNumber}` : ''}{u.loadLimit ? ` • Limit: ${u.loadLimit} kWh` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'loc',
      header: `${cfg.buildingLabel} / Floor`,
      render: (u) => (
        <span className="text-xs text-[#5C6B73]">
          {buildings.find((b) => b.id === u.buildingId)?.name} • {floors.find((f) => f.id === u.floorId)?.name}
        </span>
      ),
    },
    {
      key: 'rent',
      header: cfg.supportsMaintenanceCharges ? 'Rent + CAM' : 'Monthly Rent',
      render: (u) => (
        <div className="text-xs">
          <p className="font-bold text-[#0C1214] dark:text-blue-300">{formatCurrency(u.monthlyRent)}</p>
          {cfg.supportsMaintenanceCharges && u.maintenanceCharge ? (
            <p className="text-[#5C6B73]">+ {formatCurrency(u.maintenanceCharge)} CAM</p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'occupant',
      header: cfg.supportsBeds ? 'Bed Occupancy' : cfg.residentLabel,
      render: (u) =>
        cfg.supportsBeds ? (
          <span className="text-xs font-medium">
            {u.beds.filter((b) => b.status === 'Occupied').length} / {u.beds.length} Beds Occupied
          </span>
        ) : (
          <span className="text-xs">{u.customerName ?? '— Vacant —'}</span>
        ),
    },
    { key: 'status', header: 'Status', render: (u) => <StatusBadge status={u.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (u) => (
        <div className="flex items-center gap-1">
          <Select
            value={u.status}
            onChange={(e) => void handleStatusChange(u, e.target.value as OccupancyStatus)}
            className="w-32 py-1 text-xs"
          >
            <option value="Available">Available</option>
            <option value="Occupied">Occupied</option>
            <option value="Partially Occupied">Partially Occupied</option>
            <option value="Maintenance">Maintenance</option>
          </Select>
          <Button size="icon" variant="ghost" className="text-[#DC2626]" onClick={() => void handleDeleteUnit(u.id)}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <AnimatedPage>
      <PageHeader
        title={`${cfg.unitPlural} Management`}
        description={`Dynamically adapted for ${cfg.name} (${cfg.hierarchy.join(' → ')}). Switch property below to see fields adapt automatically.`}
        breadcrumbs={[{ label: 'Manager', to: '/manager/dashboard' }, { label: cfg.unitPlural }]}
        actions={
          <Button variant="primary" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Add {cfg.unitLabel}
          </Button>
        }
      />

      {/* Property Switcher Banner */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#CCFBF1]/70 dark:border-teal-800/50 bg-[#F0FDFA]/70 dark:bg-teal-950/40 backdrop-blur-md p-4">
        <div className="flex items-center gap-3">
          <Info className="h-4 w-4 text-[#0F766E] shrink-0" />
          <div className="text-xs">
            <span className="font-bold text-[#0C1214] dark:text-blue-200">Active Property Context:</span>{' '}
            <span className="text-[#5C6B73] dark:text-slate-300">
              {cfg.supportsBeds ? 'Bed-level allocation enabled' : 'Whole-unit / Lease allocation enabled'}
              {cfg.supportsMaintenanceCharges ? ' • CAM Charges active' : ''}
            </span>
          </div>
        </div>
        <Select
          value={selectedPropId}
          onChange={(e) => setSelectedPropId(e.target.value)}
          className="w-64 py-1.5 text-xs bg-white/75 dark:bg-obsidian-800/75"
        >
          {myProps.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({getPropertyTypeConfig(p.type).name})
            </option>
          ))}
        </Select>
      </div>

      <DataTable
        data={filteredUnits}
        columns={columns}
        keyExtractor={(u) => u.id}
        searchPlaceholder={`Search ${cfg.unitPlural.toLowerCase()}...`}
        searchFilter={(u, q) => u.unitNumber.toLowerCase().includes(q) || u.category.toLowerCase().includes(q)}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`Add New ${cfg.unitLabel}`}
        description={`Property: ${activeProp?.name} (${cfg.name})`}
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleSave} disabled={saving}>{saving ? 'Creating...' : `Create ${cfg.unitLabel}`}</Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField label={cfg.buildingLabel}>
              <Select value={form.buildingId} onChange={(e) => setForm({ ...form, buildingId: e.target.value })}>
                {propBuildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </Select>
            </FormField>
            <FormField label={cfg.floorLabel}>
              <Select value={form.floorId} onChange={(e) => setForm({ ...form, floorId: e.target.value })}>
                {propFloors.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </Select>
            </FormField>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label={`${cfg.unitLabel} Number`} required>
              <Input value={form.unitNumber} onChange={(e) => setForm({ ...form, unitNumber: e.target.value })} placeholder={cfg.supportsBeds ? 'Room 305' : 'Flat 602'} />
            </FormField>
            <FormField label="Category / Type">
              <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            </FormField>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Electricity Meter #">
              <Input value={form.meterNumber} onChange={(e) => setForm({ ...form, meterNumber: e.target.value })} placeholder="e.g. MTR-305" />
            </FormField>
            <FormField label="Load Limit (kWh)">
              <Input type="number" min={0} value={form.loadLimit} onChange={(e) => setForm({ ...form, loadLimit: Number(e.target.value) })} placeholder="e.g. 300" />
            </FormField>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <FormField label="Area (sq.ft)"><Input type="number" value={form.areaSqFt} onChange={(e) => setForm({ ...form, areaSqFt: Number(e.target.value) })} /></FormField>
            <FormField label="Monthly Rent (₹)"><Input type="number" value={form.monthlyRent} onChange={(e) => setForm({ ...form, monthlyRent: Number(e.target.value) })} /></FormField>
            <FormField label="Deposit (₹)"><Input type="number" value={form.depositAmount} onChange={(e) => setForm({ ...form, depositAmount: Number(e.target.value) })} /></FormField>
          </div>
          {cfg.supportsBeds && (
            <FormField label="Number of Beds in Room" hint="Beds will be auto-generated for individual PG/Hostel allocation.">
              <Input type="number" min={1} max={8} value={form.bedCount} onChange={(e) => setForm({ ...form, bedCount: Number(e.target.value) })} />
            </FormField>
          )}
          {cfg.supportsMaintenanceCharges && (
            <FormField label="Monthly CAM / Maintenance Charge (₹)">
              <Input type="number" value={form.maintenanceCharge} onChange={(e) => setForm({ ...form, maintenanceCharge: Number(e.target.value) })} />
            </FormField>
          )}
        </form>
      </Modal>
    </AnimatedPage>
  )
}

export function ManagerBedsPage() {
  const assignedIds = useAssignedPropertyIds()
  const { properties, units, updateUnit } = useAppStore()
  const bedProps = properties.filter(
    (p) => assignedIds.includes(p.id) && getPropertyTypeConfig(p.type).supportsBeds
  )
  const bedUnits = units.filter((u) => bedProps.some((p) => p.id === u.propertyId))

  React.useEffect(() => {
    const token = useAuthStore.getState().accessToken
    if (!token) return
    let active = true
    Promise.allSettled([managerApi.getProperties(), managerApi.getUnits()]).then(([propsRes, unitsRes]) => {
      if (!active) return
      useAppStore.setState((state) => ({
        properties: propsRes.status === 'fulfilled' ? propsRes.value : state.properties,
        units: unitsRes.status === 'fulfilled' ? unitsRes.value : state.units,
      }))
    })
    return () => {
      active = false
    }
  }, [])

  const toggleBedMaintenance = (unit: RoomUnit, bedId: string) => {
    const beds = unit.beds.map((b) =>
      b.id === bedId
        ? { ...b, status: b.status === 'Maintenance' ? ('Available' as const) : ('Maintenance' as const) }
        : b
    )
    updateUnit(unit.id, { beds })
    toast.success('Bed status updated')
  }

  return (
    <AnimatedPage>
      <PageHeader
        title="Bed Management"
        description="Bed-level inventory and allocation strictly for PG, Hostel, and Co-living properties."
        breadcrumbs={[{ label: 'Manager', to: '/manager/dashboard' }, { label: 'Bed Management' }]}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {bedUnits.map((u) => {
          const prop = properties.find((p) => p.id === u.propertyId)
          return (
            <div key={u.id} className="rounded-xl border border-white/40 dark:border-white/10 bg-white/65 dark:bg-obsidian-900/55 backdrop-blur-xl p-5 shadow-card space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-[#0C1214] dark:text-white">{u.unitNumber}</h3>
                  <p className="text-xs text-[#5C6B73]">{prop?.name} • {u.category}</p>
                </div>
                <StatusBadge status={u.status} />
              </div>

              <div className="space-y-2">
                {u.beds.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between rounded-lg border border-[#E5E3DC] dark:border-slate-800 p-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <BedDouble className="h-4 w-4 text-[#0F766E]" />
                      <div>
                        <p className="font-semibold">{b.bedNumber} — {formatCurrency(b.monthlyRent)}/mo</p>
                        <p className="text-[#5C6B73]">{b.customerName ?? 'Unallocated'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={b.status} />
                      {b.status !== 'Occupied' && (
                        <Button size="sm" variant="ghost" onClick={() => toggleBedMaintenance(u, b.id)}>
                          {b.status === 'Maintenance' ? 'Set Ready' : 'Hold'}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </AnimatedPage>
  )
}
