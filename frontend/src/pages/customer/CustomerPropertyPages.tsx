import * as React from 'react'
import { Link } from 'react-router-dom'
import { Building2, DoorOpen, FileText, MapPin, Phone, Mail, Upload, CheckCircle2, Zap } from 'lucide-react'
import { AnimatedPage } from '@/components/common/AnimatedPage'
import { PageHeader } from '@/components/common/PageHeader'
import { SectionCard } from '@/components/cards/StatCard'
import { PropertyTypeBadge, StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/common/Button'
import { ElectricityLoadBar, getDailyBillMetrics } from '@/components/common/ElectricityLoadBar'
import { useAppStore } from '@/store/useAppStore'
import { useAuthStore } from '@/store/useAuthStore'
import { customerApi } from '@/services/api/customerApi'
import { formatCurrency, formatDate } from '@/utils/formatters'
import { getPropertyTypeConfig } from '@/utils/propertyTypeConfig'
import { toast } from 'sonner'

function useCurrentCustomer() {
  const { currentUser } = useAuthStore()
  const { customers } = useAppStore()
  return customers.find((c) => c.id === (currentUser?.customerId ?? 'CUST-001')) ?? customers[0]
}

export function CustomerPropertyPage() {
  const customer = useCurrentCustomer()
  const { properties, buildings, floors, managers } = useAppStore()

  React.useEffect(() => {
    const token = useAuthStore.getState().accessToken
    if (!token) return
    let active = true
    Promise.allSettled([
      customerApi.getCustomers(),
      customerApi.getProperties(),
      customerApi.getBuildings(),
      customerApi.getFloors(),
      customerApi.getManagers(),
    ]).then(([custsRes, propsRes, bldsRes, flrsRes, mgrsRes]) => {
      if (!active) return
      useAppStore.setState((state) => ({
        customers: custsRes.status === 'fulfilled' ? custsRes.value : state.customers,
        properties: propsRes.status === 'fulfilled' ? propsRes.value : state.properties,
        buildings: bldsRes.status === 'fulfilled' ? bldsRes.value : state.buildings,
        floors: flrsRes.status === 'fulfilled' ? flrsRes.value : state.floors,
        managers: mgrsRes.status === 'fulfilled' ? mgrsRes.value : state.managers,
      }))
    })
    return () => {
      active = false
    }
  }, [])
  const property = properties.find((p) => p.id === customer.propertyId)
  const building = buildings.find((b) => b.id === customer.buildingId)
  const floor = floors.find((f) => f.id === customer.floorId)
  const manager = managers.find((m) => property?.assignedManagerIds.includes(m.id))

  if (!property) return null
  const cfg = getPropertyTypeConfig(property.type)

  return (
    <AnimatedPage>
      <PageHeader
        title="My Property"
        description="Overview of your residence, building details, amenities, and property manager contact."
        breadcrumbs={[{ label: 'Customer', to: '/customer/dashboard' }, { label: 'My Property' }]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <SectionCard title={property.name} description={`${property.address}, ${property.city}, ${property.state} - ${property.pinCode}`} className="lg:col-span-8">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <PropertyTypeBadge type={property.type} />
              <StatusBadge status={property.status} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-xl bg-white/50 dark:bg-white/5 border border-white/40 dark:border-white/10 backdrop-blur-md p-4 text-sm">
              <div><p className="text-xs text-[#5C6B73]">My {cfg.buildingLabel}</p><p className="font-bold mt-0.5">{building?.name ?? 'Main Wing'}</p></div>
              <div><p className="text-xs text-[#5C6B73]">My {cfg.floorLabel}</p><p className="font-bold mt-0.5">{floor?.name ?? '1st Floor'}</p></div>
              <div><p className="text-xs text-[#5C6B73]">Resident Type</p><p className="font-bold mt-0.5">{customer.residentType}</p></div>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#5C6B73] mb-2.5">Included Amenities</h4>
              <div className="flex flex-wrap gap-2">
                {property.amenities.map((a) => (
                  <span key={a} className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E3DC] dark:border-slate-700 px-3 py-1.5 text-xs font-medium">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" /> {a}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Property Manager Contact" className="lg:col-span-4">
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-3 pb-3 border-b border-[#E5E3DC] dark:border-slate-800">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0C1214] text-white font-bold">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <p className="font-bold">{manager?.name ?? property.ownerName}</p>
                <p className="text-xs text-[#5C6B73]">Assigned Property Manager</p>
              </div>
            </div>
            <p className="flex items-center gap-2 text-xs"><Phone className="h-4 w-4 text-[#0F766E]" /> {manager?.phone ?? property.contactNumber}</p>
            <p className="flex items-center gap-2 text-xs"><Mail className="h-4 w-4 text-[#0F766E]" /> {manager?.email ?? property.email}</p>
            <p className="flex items-center gap-2 text-xs"><MapPin className="h-4 w-4 text-[#0F766E]" /> {property.city}, {property.state}</p>
          </div>
        </SectionCard>
      </div>
    </AnimatedPage>
  )
}

export function CustomerRoomPage() {
  const customer = useCurrentCustomer()
  const { units, buildings, floors, electricityBills, settings } = useAppStore()

  React.useEffect(() => {
    const token = useAuthStore.getState().accessToken
    if (!token) return
    let active = true
    Promise.allSettled([
      customerApi.getCustomers(),
      customerApi.getUnits(),
      customerApi.getBuildings(),
      customerApi.getFloors(),
      customerApi.getElectricityBills(),
      customerApi.getSettings(),
    ]).then(([custsRes, unitsRes, bldsRes, flrsRes, billsRes, settingsRes]) => {
      if (!active) return
      useAppStore.setState((state) => ({
        customers: custsRes.status === 'fulfilled' ? custsRes.value : state.customers,
        units: unitsRes.status === 'fulfilled' ? unitsRes.value : state.units,
        buildings: bldsRes.status === 'fulfilled' ? bldsRes.value : state.buildings,
        floors: flrsRes.status === 'fulfilled' ? flrsRes.value : state.floors,
        electricityBills: billsRes.status === 'fulfilled' ? billsRes.value : state.electricityBills,
        settings: settingsRes.status === 'fulfilled' ? settingsRes.value : state.settings,
      }))
    })
    return () => {
      active = false
    }
  }, [])
  const unit = units.find((u) => u.id === customer.unitId)
  const building = buildings.find((b) => b.id === customer.buildingId)
  const floor = floors.find((f) => f.id === customer.floorId)
  const myBed = unit?.beds.find((b) => b.id === customer.bedId)
  const roomBills = electricityBills.filter((b) => b.unitId === customer.unitId)
  const latestBill = roomBills[0]
  const roomLoadLimit = latestBill?.loadLimit ?? unit?.loadLimit ?? settings.electricityLoadLimit ?? 300

  if (!unit) return null

  return (
    <AnimatedPage>
      <PageHeader
        title="My Room / Flat Details"
        description="Complete unit specifications, bed allocation, and tenancy agreement summary."
        breadcrumbs={[{ label: 'Customer', to: '/customer/dashboard' }, { label: 'My Room / Flat' }]}
      />

      <SectionCard
        title={`${unit.unitNumber} — ${unit.category}`}
        description={`${building?.name ?? ''} • ${floor?.name ?? ''}`}
        action={<StatusBadge status={customer.status} />}
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          <div className="rounded-lg bg-white/50 dark:bg-white/5 border border-white/40 dark:border-white/10 backdrop-blur-md p-3.5">
            <p className="text-xs text-[#5C6B73]">Area</p>
            <p className="text-base font-bold mt-0.5">{unit.areaSqFt} sq.ft</p>
          </div>
          <div className="rounded-lg bg-white/50 dark:bg-white/5 border border-white/40 dark:border-white/10 backdrop-blur-md p-3.5">
            <p className="text-xs text-[#5C6B73]">Monthly Rent</p>
            <p className="text-base font-bold text-[#0C1214] dark:text-blue-300 mt-0.5">{formatCurrency(customer.monthlyRent)}</p>
          </div>
          <div className="rounded-lg bg-white/50 dark:bg-white/5 border border-white/40 dark:border-white/10 backdrop-blur-md p-3.5">
            <p className="text-xs text-[#5C6B73]">Security Deposit</p>
            <p className="text-base font-bold mt-0.5">{formatCurrency(customer.deposit)}</p>
          </div>
          <div className="rounded-lg bg-white/50 dark:bg-white/5 border border-white/40 dark:border-white/10 backdrop-blur-md p-3.5">
            <p className="text-xs text-[#5C6B73]">{myBed ? 'Allocated Bed' : 'Move-In Date'}</p>
            <p className="text-base font-bold mt-0.5">{myBed ? myBed.bedNumber : formatDate(customer.moveInDate)}</p>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#5C6B73]">Unit Facilities</h4>
          <div className="flex flex-wrap gap-2">
            {unit.amenities.map((a) => (
              <span key={a} className="inline-flex items-center gap-1.5 rounded-lg bg-[#F0FDFA]/75 dark:bg-teal-950/50 border border-[#CCFBF1]/60 dark:border-teal-800/40 px-3 py-1.5 text-xs font-semibold text-[#0C1214] dark:text-teal-300">
                <DoorOpen className="h-3.5 w-3.5" /> {a}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-white/30 dark:border-white/10">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <Zap className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold">
                  Room Electricity Bill ({unit.unitNumber}
                  {(latestBill?.meterNumber ?? unit.meterNumber) ? ` • Meter ${latestBill?.meterNumber ?? unit.meterNumber}` : ''})
                </h4>
                <p className="text-xs text-[#5C6B73] dark:text-slate-400">Live sub-meter reading &amp; monthly power charges for your room</p>
              </div>
            </div>
            <Link to="/customer/electricity">
              <Button size="sm" variant="accent">View All Room Bills</Button>
            </Link>
          </div>

          {latestBill ? (
            <div className="space-y-4 rounded-xl bg-white/50 dark:bg-white/5 border border-white/40 dark:border-white/10 backdrop-blur-md p-4">
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                <div>
                  <p className="text-[11px] text-[#5C6B73]">Billing Month</p>
                  <p className="text-sm font-bold mt-0.5">{latestBill.billingMonth}</p>
                </div>
                <div>
                  <p className="text-[11px] text-[#5C6B73]">Meter Reading</p>
                  <p className="text-sm font-semibold mt-0.5 font-mono">{latestBill.previousReading} → {latestBill.currentReading}</p>
                </div>
                <div>
                  <p className="text-[11px] text-[#5C6B73]">Units Used</p>
                  <p className="text-sm font-bold text-amber-600 dark:text-amber-400 mt-0.5">{latestBill.unitsConsumed} kWh</p>
                </div>
                <div>
                  <p className="text-[11px] text-[#5C6B73]">Daily Bill Avg</p>
                  <p className="text-sm font-bold text-[#0F766E] dark:text-teal-300 mt-0.5">
                    {formatCurrency(getDailyBillMetrics(latestBill.unitsConsumed, latestBill.totalAmount).dailyBill)}/day
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#5C6B73]">Bill Amount (@ ₹{latestBill.ratePerUnit}/u)</p>
                  <p className="text-sm font-extrabold mt-0.5">{formatCurrency(latestBill.totalAmount)}</p>
                </div>
                <div className="flex flex-col justify-between items-start sm:items-end">
                  <StatusBadge status={latestBill.status} />
                  <span className="text-[11px] text-[#5C6B73] mt-1">Due {formatDate(latestBill.dueDate)}</span>
                </div>
              </div>
              <div className="pt-3 border-t border-white/30 dark:border-white/10">
                <ElectricityLoadBar unitsConsumed={latestBill.unitsConsumed} limit={roomLoadLimit} />
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#5C6B73]">No electricity meter readings recorded for this room yet.</p>
          )}
        </div>
      </SectionCard>
    </AnimatedPage>
  )
}

export function CustomerDocumentsPage() {
  const customer = useCurrentCustomer()
  const { updateCustomer } = useAppStore()

  React.useEffect(() => {
    const token = useAuthStore.getState().accessToken
    if (!token) return
    let active = true
    Promise.allSettled([customerApi.getCustomers()]).then(([custsRes]) => {
      if (!active) return
      if (custsRes.status === 'fulfilled') {
        useAppStore.setState({ customers: custsRes.value })
      }
    })
    return () => {
      active = false
    }
  }, [])

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const nextDocs = [
      {
        id: `CDOC-${Date.now()}`,
        name: file.name,
        category: 'Other' as const,
        uploadedAt: new Date().toISOString().slice(0, 10),
        size: `${Math.max(12, Math.round(file.size / 1024))} KB`,
      },
      ...customer.documents,
    ]
    updateCustomer(customer.id, { documents: nextDocs })
    toast.success(`Added demo document "${file.name}"`)
  }

  return (
    <AnimatedPage>
      <PageHeader
        title="My Documents"
        description="Access your rental agreement, verified KYC copies, and downloadable receipts."
        breadcrumbs={[{ label: 'Customer', to: '/customer/dashboard' }, { label: 'My Documents' }]}
        actions={
          <label className="inline-flex items-center gap-2 rounded-lg bg-[#0C1214] px-4 py-2 text-sm font-medium text-white cursor-pointer hover:bg-[#1E3A8A]">
            <Upload className="h-4 w-4" /> Upload Demo File
            <input type="file" className="hidden" onChange={handleUpload} />
          </label>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {customer.documents.map((d) => (
          <div key={d.id} className="rounded-xl border border-white/40 dark:border-white/10 bg-white/65 dark:bg-obsidian-900/55 backdrop-blur-xl p-4 shadow-card flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F0FDFA]/80 dark:bg-teal-950/60 text-[#0F766E] dark:text-teal-300">
                <FileText className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{d.name}</p>
                <p className="text-xs text-[#5C6B73]">{d.category} • {d.size}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Uploaded {formatDate(d.uploadedAt)}</p>
              </div>
            </div>
            <Button size="sm" variant="outline" onClick={() => toast.info(`Previewing ${d.name} (demo)`)}>
              View
            </Button>
          </div>
        ))}
      </div>
    </AnimatedPage>
  )
}
