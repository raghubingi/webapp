import * as React from 'react'
import { Plus, UserMinus, Eye, CheckCircle2, Upload } from 'lucide-react'
import { AnimatedPage } from '@/components/common/AnimatedPage'
import { PageHeader } from '@/components/common/PageHeader'
import { SectionCard } from '@/components/cards/StatCard'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/common/Button'
import { Modal, ConfirmDialog } from '@/components/modals/Modal'
import { FormField, Input, Select } from '@/components/common/Input'
import { useAppStore } from '@/store/useAppStore'
import { useAuthStore } from '@/store/useAuthStore'
import { managerApi } from '@/services/api/managerApi'
import type { Booking, BookingStatus, CustomerRecord } from '@/types'
import { formatCurrency, formatDate } from '@/utils/formatters'
import { getPropertyTypeConfig } from '@/utils/propertyTypeConfig'
import { toast } from 'sonner'

export function ManagerCustomersPage() {
  const { currentUser } = useAuthStore()
  const assignedIds = currentUser?.assignedPropertyIds ?? ['PROP-001', 'PROP-002', 'PROP-005']
  const { customers, properties, units, moveOutCustomer } = useAppStore()
  const myCustomers = customers.filter((c) => assignedIds.includes(c.propertyId))
  const [viewing, setViewing] = React.useState<CustomerRecord | null>(null)
  const [moveOutTarget, setMoveOutTarget] = React.useState<CustomerRecord | null>(null)

  React.useEffect(() => {
    const token = useAuthStore.getState().accessToken
    if (!token) return
    let active = true
    Promise.allSettled([
      managerApi.getCustomers(),
      managerApi.getProperties(),
      managerApi.getUnits(),
    ]).then(([custsRes, propsRes, unitsRes]) => {
      if (!active) return
      useAppStore.setState((state) => ({
        customers: custsRes.status === 'fulfilled' ? custsRes.value : state.customers,
        properties: propsRes.status === 'fulfilled' ? propsRes.value : state.properties,
        units: unitsRes.status === 'fulfilled' ? unitsRes.value : state.units,
      }))
    })
    return () => {
      active = false
    }
  }, [])

  const handleMoveOut = async () => {
    if (!moveOutTarget) return
    if (useAuthStore.getState().accessToken) {
      try {
        const updated = await managerApi.moveOutCustomer(moveOutTarget.id)
        const refreshedUnits = await managerApi.getUnits().catch(() => null)
        useAppStore.setState((s) => ({
          customers: s.customers.map((c) => (c.id === moveOutTarget.id ? updated : c)),
          units: refreshedUnits ?? s.units,
        }))
        toast.success(`${moveOutTarget.fullName} moved out & unit occupancy updated.`)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to process move-out.')
      }
      return
    }
    moveOutCustomer(moveOutTarget.id)
    toast.success(`${moveOutTarget.fullName} moved out & unit occupancy updated.`)
  }

  const columns: Column<CustomerRecord>[] = [
    {
      key: 'name',
      header: 'Tenant / Resident',
      sortable: true,
      sortValue: (c) => c.fullName,
      render: (c) => (
        <div>
          <p className="font-semibold">{c.fullName}</p>
          <p className="text-xs text-[#5C6B73]">{c.phone} • {c.email}</p>
        </div>
      ),
    },
    {
      key: 'unit',
      header: 'Property & Unit',
      render: (c) => {
        const p = properties.find((x) => x.id === c.propertyId)
        const u = units.find((x) => x.id === c.unitId)
        return (
          <div>
            <p className="text-xs font-semibold">{p?.name}</p>
            <p className="text-[11px] text-[#5C6B73]">{u?.unitNumber} {c.bedId ? `• ${u?.beds.find((b) => b.id === c.bedId)?.bedNumber ?? ''}` : ''}</p>
          </div>
        )
      },
    },
    { key: 'rent', header: 'Rent / Mo', render: (c) => <span className="font-semibold">{formatCurrency(c.monthlyRent)}</span> },
    {
      key: 'due',
      header: 'Outstanding',
      render: (c) => (
        <span className={c.outstandingBalance > 0 ? 'font-bold text-[#DC2626]' : 'text-[#16A34A] font-medium'}>
          {formatCurrency(c.outstandingBalance)}
        </span>
      ),
    },
    { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (c) => (
        <div className="flex items-center gap-1">
          <Button size="sm" variant="outline" onClick={() => setViewing(c)}>
            <Eye className="h-3.5 w-3.5" /> Details
          </Button>
          {c.status === 'Active' && (
            <Button size="sm" variant="ghost" className="text-[#DC2626]" onClick={() => setMoveOutTarget(c)}>
              <UserMinus className="h-3.5 w-3.5" /> Move Out
            </Button>
          )}
        </div>
      ),
    },
  ]

  return (
    <AnimatedPage>
      <PageHeader
        title="Customer Management"
        description="Manage active tenants, agreements, deposits, and move-out handovers."
        breadcrumbs={[{ label: 'Manager', to: '/manager/dashboard' }, { label: 'Customers' }]}
      />
      <DataTable
        data={myCustomers}
        columns={columns}
        keyExtractor={(c) => c.id}
        searchPlaceholder="Search tenants..."
        searchFilter={(c, q) => c.fullName.toLowerCase().includes(q) || c.phone.includes(q)}
      />

      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title={viewing?.fullName ?? ''} size="md">
        {viewing && (
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div><p className="text-xs text-[#5C6B73]">Email</p><p>{viewing.email}</p></div>
            <div><p className="text-xs text-[#5C6B73]">Phone</p><p>{viewing.phone}</p></div>
            <div><p className="text-xs text-[#5C6B73]">KYC ID</p><p>{viewing.idDocumentType}: {viewing.idDocumentNumber}</p></div>
            <div><p className="text-xs text-[#5C6B73]">Move-In</p><p>{formatDate(viewing.moveInDate)}</p></div>
            <div><p className="text-xs text-[#5C6B73]">Agreement</p><p>{formatDate(viewing.agreementStartDate)} → {formatDate(viewing.agreementEndDate)}</p></div>
            <div><p className="text-xs text-[#5C6B73]">Deposit</p><p className="font-semibold">{formatCurrency(viewing.deposit)}</p></div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(moveOutTarget)}
        onClose={() => setMoveOutTarget(null)}
        title="Process Tenant Move-Out"
        message={`Mark ${moveOutTarget?.fullName} as Moved Out? This will automatically free their assigned room/bed for new allocations.`}
        confirmLabel="Confirm Move-Out"
        onConfirm={() => void handleMoveOut()}
      />
    </AnimatedPage>
  )
}

export function ManagerOnboardingPage() {
  const { currentUser } = useAuthStore()
  const assignedIds = currentUser?.assignedPropertyIds ?? ['PROP-001', 'PROP-002', 'PROP-005']
  const { properties, units, addCustomer } = useAppStore()
  const myProps = properties.filter((p) => assignedIds.includes(p.id))

  const [propertyId, setPropertyId] = React.useState(myProps[0]?.id ?? 'PROP-001')
  const propUnits = units.filter((u) => u.propertyId === propertyId && u.status !== 'Occupied')
  const [unitId, setUnitId] = React.useState(propUnits[0]?.id ?? '')
  const activeUnit = units.find((u) => u.id === unitId)
  const availableBeds = activeUnit?.beds.filter((b) => b.status === 'Available') ?? []
  const [bedId, setBedId] = React.useState(availableBeds[0]?.id ?? '')
  const [saving, setSaving] = React.useState(false)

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

  const [form, setForm] = React.useState({
    fullName: '',
    phone: '',
    email: '',
    address: '',
    idDocumentType: 'Aadhaar' as CustomerRecord['idDocumentType'],
    idDocumentNumber: '',
    idDocumentFileName: '',
    moveInDate: new Date().toISOString().slice(0, 10),
    agreementStartDate: new Date().toISOString().slice(0, 10),
    agreementEndDate: '2027-11-24',
    deposit: 25000,
    monthlyRent: 14500,
  })

  React.useEffect(() => {
    const firstUnit = units.find((u) => u.propertyId === propertyId && u.status !== 'Occupied')
    setUnitId(firstUnit?.id ?? '')
    setBedId(firstUnit?.beds.find((b) => b.status === 'Available')?.id ?? '')
    if (firstUnit) {
      setForm((f) => ({ ...f, monthlyRent: firstUnit.monthlyRent, deposit: firstUnit.depositAmount }))
    }
  }, [propertyId, units])

  const cfg = getPropertyTypeConfig(properties.find((p) => p.id === propertyId)?.type)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.fullName.trim() || !form.phone.trim() || !unitId) {
      return toast.error('Full name, phone, and an available unit are required.')
    }
    const unit = units.find((u) => u.id === unitId)!
    const resolvedBedId = cfg.supportsBeds ? bedId || availableBeds[0]?.id : undefined
    const resolvedResidentType = cfg.supportsBeds ? 'PG Occupant' : cfg.supportsLeaseDetails ? 'Business Tenant' : 'Tenant'

    if (useAuthStore.getState().accessToken) {
      setSaving(true)
      try {
        const created = await managerApi.onboardCustomer({
          fullName: form.fullName,
          phone: form.phone,
          email: form.email,
          address: form.address,
          idDocumentType: form.idDocumentType,
          idDocumentNumber: form.idDocumentNumber,
          propertyId,
          buildingId: unit.buildingId,
          floorId: unit.floorId,
          unitId,
          bedId: resolvedBedId,
          moveInDate: form.moveInDate,
          agreementStartDate: form.agreementStartDate,
          agreementEndDate: form.agreementEndDate,
          deposit: form.deposit,
          monthlyRent: form.monthlyRent,
          outstandingBalance: 0,
          nextDueDate: '2026-12-05',
          status: 'Active',
          residentType: resolvedResidentType,
        })
        const refreshedUnits = await managerApi.getUnits().catch(() => null)
        useAppStore.setState((s) => ({
          customers: [...s.customers, created],
          units: refreshedUnits ?? s.units,
        }))
        toast.success(`Onboarded ${form.fullName} & automatically updated ${unit.unitNumber} occupancy!`)
        setForm({ ...form, fullName: '', phone: '', email: '', address: '', idDocumentNumber: '', idDocumentFileName: '' })
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to onboard tenant.')
      } finally {
        setSaving(false)
      }
      return
    }

    addCustomer({
      ...form,
      propertyId,
      buildingId: unit.buildingId,
      floorId: unit.floorId,
      unitId,
      bedId: resolvedBedId,
      outstandingBalance: 0,
      nextDueDate: '2026-12-05',
      status: 'Active',
      residentType: resolvedResidentType,
    })
    toast.success(`Onboarded ${form.fullName} & automatically updated ${unit.unitNumber} occupancy!`)
    setForm({ ...form, fullName: '', phone: '', email: '', address: '', idDocumentNumber: '', idDocumentFileName: '' })
  }

  return (
    <AnimatedPage>
      <PageHeader
        title="Tenant Onboarding & Move-In"
        description="Register a new customer, upload demo KYC proof, and allocate an available unit or bed."
        breadcrumbs={[{ label: 'Manager', to: '/manager/dashboard' }, { label: 'Tenant Onboarding' }]}
      />

      <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
        <SectionCard title="1. Personal & KYC Details">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Full Name" required><Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="e.g. Karthik Sharma" /></FormField>
            <FormField label="Phone Number" required><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98..." /></FormField>
            <FormField label="Email Address"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></FormField>
            <FormField label="Permanent Address"><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></FormField>
            <FormField label="ID Document Type">
              <Select value={form.idDocumentType} onChange={(e) => setForm({ ...form, idDocumentType: e.target.value as CustomerRecord['idDocumentType'] })}>
                <option value="Aadhaar">Aadhaar</option>
                <option value="PAN">PAN</option>
                <option value="Passport">Passport</option>
                <option value="Driving License">Driving License</option>
                <option value="Company GST">Company GST</option>
              </Select>
            </FormField>
            <FormField label="ID Document Number"><Input value={form.idDocumentNumber} onChange={(e) => setForm({ ...form, idDocumentNumber: e.target.value })} placeholder="XXXX-XXXX-1234" /></FormField>
            <FormField label="Identification Document (Demo Upload)" className="sm:col-span-2">
              <label className="flex items-center justify-between rounded-lg border border-dashed border-[#CBD5E1] dark:border-white/20 bg-white/50 dark:bg-white/5 backdrop-blur-md px-4 py-3 cursor-pointer hover:border-[#0F766E]">
                <span className="flex items-center gap-2 text-xs text-[#5C6B73]">
                  <Upload className="h-4 w-4 text-[#0F766E]" />
                  {form.idDocumentFileName || 'Click to attach PDF / Image (simulated local preview)'}
                </span>
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => setForm({ ...form, idDocumentFileName: e.target.files?.[0]?.name || '' })}
                />
              </label>
            </FormField>
          </div>
        </SectionCard>

        <SectionCard title="2. Property Allocation & Agreement Terms">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="Assigned Property" required>
              <Select value={propertyId} onChange={(e) => setPropertyId(e.target.value)}>
                {myProps.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </FormField>
            <FormField label={`Available ${cfg.unitLabel}`} required>
              <Select value={unitId} onChange={(e) => setUnitId(e.target.value)}>
                {propUnits.length === 0 && <option value="">No vacant units</option>}
                {propUnits.map((u) => <option key={u.id} value={u.id}>{u.unitNumber} ({u.status})</option>)}
              </Select>
            </FormField>
            {cfg.supportsBeds && (
              <FormField label="Available Bed" required>
                <Select value={bedId} onChange={(e) => setBedId(e.target.value)}>
                  {availableBeds.map((b) => <option key={b.id} value={b.id}>{b.bedNumber}</option>)}
                </Select>
              </FormField>
            )}
            <FormField label="Move-In Date"><Input type="date" value={form.moveInDate} onChange={(e) => setForm({ ...form, moveInDate: e.target.value })} /></FormField>
            <FormField label="Agreement Start"><Input type="date" value={form.agreementStartDate} onChange={(e) => setForm({ ...form, agreementStartDate: e.target.value })} /></FormField>
            <FormField label="Agreement End"><Input type="date" value={form.agreementEndDate} onChange={(e) => setForm({ ...form, agreementEndDate: e.target.value })} /></FormField>
            <FormField label="Security Deposit (₹)"><Input type="number" value={form.deposit} onChange={(e) => setForm({ ...form, deposit: Number(e.target.value) })} /></FormField>
            <FormField label="Monthly Rent (₹)"><Input type="number" value={form.monthlyRent} onChange={(e) => setForm({ ...form, monthlyRent: Number(e.target.value) })} /></FormField>
          </div>
        </SectionCard>

        <Button type="submit" variant="primary" size="lg" disabled={saving}>
          <CheckCircle2 className="h-4 w-4" /> {saving ? 'Onboarding...' : 'Complete Onboarding & Allocate Unit'}
        </Button>
      </form>
    </AnimatedPage>
  )
}

export function ManagerBookingsPage() {
  const { currentUser } = useAuthStore()
  const assignedIds = currentUser?.assignedPropertyIds ?? ['PROP-001', 'PROP-002', 'PROP-005']
  const { properties, units, bookings, addBooking, updateBookingStatus } = useAppStore()
  const myProps = properties.filter((p) => assignedIds.includes(p.id))
  const myBookings = bookings.filter((b) => assignedIds.includes(b.propertyId))

  const [open, setOpen] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [form, setForm] = React.useState({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    propertyId: myProps[0]?.id ?? 'PROP-001',
    unitId: units.find((u) => u.propertyId === (myProps[0]?.id ?? 'PROP-001'))?.id ?? '',
    checkInDate: '2026-12-01',
    monthlyRent: 15000,
    tokenAmount: 5000,
  })

  React.useEffect(() => {
    const token = useAuthStore.getState().accessToken
    if (!token) return
    let active = true
    Promise.allSettled([
      managerApi.getProperties(),
      managerApi.getUnits(),
      managerApi.getBookings(),
    ]).then(([propsRes, unitsRes, bookingsRes]) => {
      if (!active) return
      useAppStore.setState((state) => ({
        properties: propsRes.status === 'fulfilled' ? propsRes.value : state.properties,
        units: unitsRes.status === 'fulfilled' ? unitsRes.value : state.units,
        bookings: bookingsRes.status === 'fulfilled' ? bookingsRes.value : state.bookings,
      }))
    })
    return () => {
      active = false
    }
  }, [])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.customerName.trim()) return toast.error('Customer name is required.')
    const unit = units.find((u) => u.id === form.unitId)
    const bedId = unit?.beds.find((b) => b.status === 'Available')?.id

    if (useAuthStore.getState().accessToken) {
      setSaving(true)
      try {
        const created = await managerApi.createBooking({
          ...form,
          buildingId: unit?.buildingId ?? '',
          bedId,
          status: 'Confirmed',
        })
        useAppStore.setState((s) => ({ bookings: [...s.bookings, created] }))
        toast.success('New booking created!')
        setOpen(false)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to create booking.')
      } finally {
        setSaving(false)
      }
      return
    }

    addBooking({
      ...form,
      buildingId: unit?.buildingId ?? '',
      bedId,
      status: 'Confirmed',
    })
    toast.success('New booking created!')
    setOpen(false)
  }

  const handleStatusUpdate = async (booking: Booking, nextStatus: BookingStatus) => {
    if (useAuthStore.getState().accessToken) {
      try {
        const updated = await managerApi.updateBookingStatus(booking.id, nextStatus)
        const refreshedUnits = nextStatus === 'Checked In' ? await managerApi.getUnits().catch(() => null) : null
        useAppStore.setState((s) => ({
          bookings: s.bookings.map((b) => (b.id === booking.id ? updated : b)),
          units: refreshedUnits ?? s.units,
        }))
        toast.success(
          nextStatus === 'Checked In'
            ? `${booking.customerName} checked in & room occupancy updated!`
            : 'Booking confirmed'
        )
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to update booking status.')
      }
      return
    }

    updateBookingStatus(booking.id, nextStatus)
    toast.success(
      nextStatus === 'Checked In'
        ? `${booking.customerName} checked in & room occupancy updated!`
        : 'Booking confirmed'
    )
  }

  const columns: Column<Booking>[] = [
    { key: 'num', header: 'Booking #', render: (b) => <span className="font-mono text-xs font-semibold text-[#0C1214] dark:text-blue-300">{b.bookingNumber}</span> },
    { key: 'cust', header: 'Applicant', render: (b) => <div><p className="font-semibold">{b.customerName}</p><p className="text-xs text-[#5C6B73]">{b.customerPhone}</p></div> },
    {
      key: 'unit',
      header: 'Allocated Property / Unit',
      render: (b) => (
        <span className="text-xs">
          {properties.find((p) => p.id === b.propertyId)?.name} • <strong>{units.find((u) => u.id === b.unitId)?.unitNumber}</strong>
        </span>
      ),
    },
    { key: 'checkin', header: 'Check-In', render: (b) => <span className="text-xs">{formatDate(b.checkInDate)}</span> },
    { key: 'token', header: 'Token Paid', render: (b) => <span className="font-semibold">{formatCurrency(b.tokenAmount)}</span> },
    { key: 'status', header: 'Status', render: (b) => <StatusBadge status={b.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (b) => (
        <div className="flex gap-1.5">
          {b.status !== 'Checked In' && b.status !== 'Cancelled' && (
            <Button
              size="sm"
              variant="success"
              onClick={() => void handleStatusUpdate(b, 'Checked In')}
            >
              Check In
            </Button>
          )}
          {b.status === 'Pending' && (
            <Button size="sm" variant="outline" onClick={() => void handleStatusUpdate(b, 'Confirmed')}>
              Confirm
            </Button>
          )}
        </div>
      ),
    },
  ]

  return (
    <AnimatedPage>
      <PageHeader
        title="Booking & Allocation"
        description="Manage room/flat/bed reservations, token payments, and check-in allocations."
        breadcrumbs={[{ label: 'Manager', to: '/manager/dashboard' }, { label: 'Bookings' }]}
        actions={
          <Button variant="primary" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> New Booking
          </Button>
        }
      />
      <DataTable
        data={myBookings}
        columns={columns}
        keyExtractor={(b) => b.id}
        searchPlaceholder="Search bookings..."
        searchFilter={(b, q) => b.customerName.toLowerCase().includes(q) || b.bookingNumber.toLowerCase().includes(q)}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create New Booking"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleCreate} disabled={saving}>{saving ? 'Saving...' : 'Save Booking'}</Button>
          </>
        }
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <FormField label="Applicant Name" required><Input value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} /></FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Phone" required><Input value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} /></FormField>
            <FormField label="Email"><Input type="email" value={form.customerEmail} onChange={(e) => setForm({ ...form, customerEmail: e.target.value })} /></FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Property">
              <Select value={form.propertyId} onChange={(e) => setForm({ ...form, propertyId: e.target.value })}>
                {myProps.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </FormField>
            <FormField label="Unit">
              <Select value={form.unitId} onChange={(e) => setForm({ ...form, unitId: e.target.value })}>
                {units.filter((u) => u.propertyId === form.propertyId).map((u) => (
                  <option key={u.id} value={u.id}>{u.unitNumber} ({u.status})</option>
                ))}
              </Select>
            </FormField>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <FormField label="Check-In Date"><Input type="date" value={form.checkInDate} onChange={(e) => setForm({ ...form, checkInDate: e.target.value })} /></FormField>
            <FormField label="Monthly Rent"><Input type="number" value={form.monthlyRent} onChange={(e) => setForm({ ...form, monthlyRent: Number(e.target.value) })} /></FormField>
            <FormField label="Token Amount"><Input type="number" value={form.tokenAmount} onChange={(e) => setForm({ ...form, tokenAmount: Number(e.target.value) })} /></FormField>
          </div>
        </form>
      </Modal>
    </AnimatedPage>
  )
}
