import * as React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Building2,
  DoorOpen,
  Users,
  IndianRupee,
  AlertCircle,
  Wrench,
  CheckCircle2,
  Home,
  UserPlus,
  Wallet,
  ArrowUpRight,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { AnimatedPage } from '@/components/common/AnimatedPage'
import { StatCard, SectionCard } from '@/components/cards/StatCard'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/common/Button'
import { useAppStore } from '@/store/useAppStore'
import { useAuthStore } from '@/store/useAuthStore'
import { managerApi } from '@/services/api/managerApi'
import { formatCurrency, formatDate } from '@/utils/formatters'
import { cn } from '@/utils/cn'

const COLLECTION_DATA = [
  { month: 'Jul', collected: 285000, pending: 45000 },
  { month: 'Aug', collected: 310000, pending: 38000 },
  { month: 'Sep', collected: 328000, pending: 24000 },
  { month: 'Oct', collected: 342000, pending: 18000 },
  { month: 'Nov', collected: 315000, pending: 68500 },
]

export function ManagerDashboard() {
  const { currentUser } = useAuthStore()
  const { properties, buildings, units, customers, transactions, invoices, maintenance, complaints } = useAppStore()

  React.useEffect(() => {
    const token = useAuthStore.getState().accessToken
    if (!token) return
    let active = true
    Promise.allSettled([
      managerApi.getProperties(),
      managerApi.getBuildings(),
      managerApi.getUnits(),
      managerApi.getCustomers(),
      managerApi.getTransactions(),
      managerApi.getInvoices(),
      managerApi.getMaintenance(),
      managerApi.getComplaints(),
    ]).then(([propsRes, bldsRes, unitsRes, custsRes, txnsRes, invRes, maintRes, compRes]) => {
      if (!active) return
      useAppStore.setState((state) => ({
        properties: propsRes.status === 'fulfilled' ? propsRes.value : state.properties,
        buildings: bldsRes.status === 'fulfilled' ? bldsRes.value : state.buildings,
        units: unitsRes.status === 'fulfilled' ? unitsRes.value : state.units,
        customers: custsRes.status === 'fulfilled' ? custsRes.value : state.customers,
        transactions: txnsRes.status === 'fulfilled' ? txnsRes.value : state.transactions,
        invoices: invRes.status === 'fulfilled' ? invRes.value : state.invoices,
        maintenance: maintRes.status === 'fulfilled' ? maintRes.value : state.maintenance,
        complaints: compRes.status === 'fulfilled' ? compRes.value : state.complaints,
      }))
    })
    return () => {
      active = false
    }
  }, [])

  const assignedIds = currentUser?.assignedPropertyIds ?? ['PROP-001', 'PROP-002', 'PROP-005']
  const myProps = properties.filter((p) => assignedIds.includes(p.id))
  const [activePropFilter, setActivePropFilter] = React.useState<string>('ALL')

  const scopedIds = activePropFilter === 'ALL' ? assignedIds : [activePropFilter]
  const myBuildings = buildings.filter((b) => scopedIds.includes(b.propertyId))
  const myUnits = units.filter((u) => scopedIds.includes(u.propertyId))
  const myCustomers = customers.filter((c) => scopedIds.includes(c.propertyId))
  const myTxns = transactions.filter((t) => scopedIds.includes(t.propertyId) && t.type === 'Rent')
  const myInvoices = invoices.filter((i) => scopedIds.includes(i.propertyId))
  const myMaint = maintenance.filter((m) => scopedIds.includes(m.propertyId))
  const myComplaints = complaints.filter((c) => scopedIds.includes(c.propertyId))

  const occupiedUnits = myUnits.filter((u) => u.status === 'Occupied' || u.status === 'Partially Occupied').length
  const availableUnits = myUnits.filter((u) => u.status === 'Available').length
  const occupancyRate = myUnits.length > 0 ? Math.round((occupiedUnits / myUnits.length) * 100) : 0
  const rentCollected = myTxns.filter((t) => t.status === 'Paid').reduce((s, t) => s + t.amount, 0)
  const pendingRent = myInvoices
    .filter((i) => i.status === 'Pending' || i.status === 'Overdue')
    .reduce((s, i) => s + (i.totalAmount - i.paidAmount), 0)
  const openMaintenance = myMaint.filter((m) => m.status !== 'Resolved' && m.status !== 'Closed').length

  const occupancyPie = [
    { name: 'Occupied', value: occupiedUnits, color: '#0F766E' },
    { name: 'Available', value: availableUnits, color: '#10B981' },
    { name: 'Maintenance', value: myUnits.filter((u) => u.status === 'Maintenance').length, color: '#D97706' },
  ]

  return (
    <AnimatedPage>
      {/* Operations Header Banner with Live Property Switcher Pills */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-[#0C1214]/95 via-[#0F2426]/90 to-[#0F766E]/90 backdrop-blur-xl p-6 text-white shadow-dock mb-7"
      >
        <div className="absolute inset-0 bg-architectural-grid opacity-35" />
        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-teal-300">
              Property Operations Desk
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Welcome, {currentUser?.name.split(' ')[0]} — Portfolio Control
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Filter live occupancy, rent collections, and resident tickets by assigned property below.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/manager/onboarding">
              <Button variant="outline" className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white">
                <UserPlus className="h-4 w-4 icon-hover-pop" /> Onboard Tenant
              </Button>
            </Link>
            <Link to="/manager/payments">
              <Button variant="accent">
                <Wallet className="h-4 w-4 icon-hover-pop" /> Collect Payment
              </Button>
            </Link>
          </div>
        </div>

        {/* Interactive Property Filter Pills */}
        <div className="relative mt-5 pt-4 border-t border-white/15 flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActivePropFilter('ALL')}
            className={cn(
              'rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all',
              activePropFilter === 'ALL'
                ? 'bg-[#0F766E] text-white shadow-sm border border-teal-400/40'
                : 'bg-white/10 text-slate-200 hover:bg-white/20 border border-white/15'
            )}
          >
            All Assigned ({myProps.length})
          </button>
          {myProps.map((p) => (
            <button
              key={p.id}
              onClick={() => setActivePropFilter(p.id)}
              className={cn(
                'rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all',
                activePropFilter === p.id
                  ? 'bg-gradient-to-r from-[#0F766E] to-[#0D9488] text-white shadow-sm border border-teal-400/40'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20 border border-white/15'
              )}
            >
              {p.name}
            </button>
          ))}
        </div>
      </motion.div>

      {/* 8-Card Operational KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-7">
        <StatCard title="Assigned Properties" value={scopedIds.length} subtitle={`${myBuildings.length} Buildings / Blocks`} icon={<Building2 className="h-5 w-5" />} accent="navy" />
        <StatCard title="Occupancy Rate" value={`${occupancyRate}%`} subtitle={`${occupiedUnits} of ${myUnits.length} units occupied`} icon={<DoorOpen className="h-5 w-5" />} accent="blue" />
        <StatCard title="Active Tenants" value={myCustomers.filter((c) => c.status === 'Active').length} subtitle={`${myCustomers.length} total records`} icon={<Users className="h-5 w-5" />} accent="sky" />
        <StatCard title="Open Maintenance" value={openMaintenance} subtitle={`${myComplaints.filter((c) => c.status !== 'Resolved' && c.status !== 'Closed').length} active complaints`} icon={<Wrench className="h-5 w-5" />} accent="amber" />
        <StatCard title="Rent Collected" value={formatCurrency(rentCollected)} icon={<CheckCircle2 className="h-5 w-5" />} accent="green" />
        <StatCard title="Pending Rent" value={formatCurrency(pendingRent)} icon={<AlertCircle className="h-5 w-5" />} accent="red" />
        <StatCard title="Available Units" value={availableUnits} subtitle="Ready for allocation" icon={<Home className="h-5 w-5" />} accent="green" />
        <StatCard title="On-Time Ratio" value="91%" trend={{ value: '+3.4%', positive: true }} icon={<IndianRupee className="h-5 w-5" />} accent="blue" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-7">
        <SectionCard title="Monthly Rent Collection vs Pending" description="Financial collection velocity (INR)" className="lg:col-span-8">
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={COLLECTION_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E3DC" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#5C6B73' }} />
                <YAxis tick={{ fontSize: 12, fill: '#5C6B73' }} tickFormatter={(v) => `₹${v / 1000}k`} />
                <Tooltip formatter={(val: unknown) => formatCurrency(Number(val))} />
                <Bar dataKey="collected" name="Collected" fill="#0F766E" radius={[8, 8, 0, 0]} />
                <Bar dataKey="pending" name="Pending" fill="#D97706" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="Live Occupancy Split" description="Unit allocation breakdown" className="lg:col-span-4">
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={occupancyPie} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={4}>
                  {occupancyPie.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 text-xs mt-2">
            {occupancyPie.map((item) => (
              <span key={item.name} className="flex items-center gap-1.5 font-medium">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                {item.name}: <strong className="text-[#0C1214] dark:text-white">{item.value}</strong>
              </span>
            ))}
          </div>
        </SectionCard>
      </div>

      {/* Bottom Split Action Board */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SectionCard
          title="Recent Rent Collections"
          action={
            <Link to="/manager/payments" className="text-xs font-bold text-[#0F766E] hover:underline flex items-center gap-1">
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <div className="space-y-3">
            {myTxns.slice(0, 5).map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-xl border border-[#ECEAE3] dark:border-slate-800 p-3 hover:border-[#0F766E]/35 transition-colors">
                <div>
                  <p className="text-sm font-bold">{t.payerName}</p>
                  <p className="text-xs text-[#5C6B73]">{t.receiptNumber} • {formatDate(t.paidAt)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-extrabold text-[#0F766E] dark:text-teal-300">{formatCurrency(t.amount)}</p>
                  <StatusBadge status={t.status} />
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Priority Complaints Queue"
          action={
            <Link to="/manager/complaints" className="text-xs font-bold text-[#0F766E] hover:underline flex items-center gap-1">
              Resolve <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <div className="space-y-3">
            {myComplaints.slice(0, 5).map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-xl border border-[#ECEAE3] dark:border-slate-800 p-3 hover:border-[#0F766E]/35 transition-colors">
                <div className="min-w-0 pr-3">
                  <p className="text-sm font-bold truncate">{c.subject}</p>
                  <p className="text-xs text-[#5C6B73]">{c.complaintNumber} • {c.category}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge status={c.priority} />
                  <StatusBadge status={c.status} />
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </AnimatedPage>
  )
}
