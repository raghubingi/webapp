import * as React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Home,
  DoorOpen,
  IndianRupee,
  AlertCircle,
  Calendar,
  CheckCircle2,
  Wrench,
  Megaphone,
  ArrowRight,
  CreditCard,
  FileText,
  MessageSquareWarning,
  Sparkles,
  Zap,
} from 'lucide-react'
import { AnimatedPage } from '@/components/common/AnimatedPage'
import { StatCard, SectionCard } from '@/components/cards/StatCard'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/common/Button'
import { useAppStore } from '@/store/useAppStore'
import { useAuthStore } from '@/store/useAuthStore'
import { customerApi } from '@/services/api/customerApi'
import { formatCurrency, formatDate } from '@/utils/formatters'

export function CustomerDashboard() {
  const { currentUser } = useAuthStore()
  const { customers, properties, units, transactions, maintenance, announcements } = useAppStore()

  React.useEffect(() => {
    const token = useAuthStore.getState().accessToken
    if (!token) return
    let active = true
    Promise.allSettled([
      customerApi.getCustomers(),
      customerApi.getProperties(),
      customerApi.getUnits(),
      customerApi.getTransactions(),
      customerApi.getMaintenance(),
      customerApi.getAnnouncements(),
    ]).then(([custsRes, propsRes, unitsRes, txnsRes, maintRes, annsRes]) => {
      if (!active) return
      useAppStore.setState((state) => ({
        customers: custsRes.status === 'fulfilled' ? custsRes.value : state.customers,
        properties: propsRes.status === 'fulfilled' ? propsRes.value : state.properties,
        units: unitsRes.status === 'fulfilled' ? unitsRes.value : state.units,
        transactions: txnsRes.status === 'fulfilled' ? txnsRes.value : state.transactions,
        maintenance: maintRes.status === 'fulfilled' ? maintRes.value : state.maintenance,
        announcements: annsRes.status === 'fulfilled' ? annsRes.value : state.announcements,
      }))
    })
    return () => {
      active = false
    }
  }, [])

  const customer = customers.find((c) => c.id === (currentUser?.customerId ?? 'CUST-001')) ?? customers[0]
  const property = properties.find((p) => p.id === customer.propertyId)
  const unit = units.find((u) => u.id === customer.unitId)
  const bed = unit?.beds.find((b) => b.id === customer.bedId)
  const myTxns = transactions.filter((t) => t.customerId === customer.id)
  const myMaint = maintenance.filter((m) => m.customerId === customer.id)
  const myAnns = announcements.filter(
    (a) => a.status === 'Published' && (a.propertyId === customer.propertyId || a.propertyId === 'ALL')
  )
  const lastTxn = myTxns[0]

  const quickActions = [
    { label: 'Pay Monthly Rent', desc: 'Instant demo checkout & receipt', to: '/customer/pay-rent', icon: CreditCard, tone: 'from-[#0F766E] to-[#14B8A6]' },
    { label: 'Room Electricity Bill', desc: 'View kWh meter & pay bill', to: '/customer/electricity', icon: Zap, tone: 'from-amber-500 to-orange-500' },
    { label: 'Maintenance Ticket', desc: 'Report electrical, AC or plumbing', to: '/customer/maintenance', icon: Wrench, tone: 'from-sky-600 to-cyan-500' },
    { label: 'Raise Complaint', desc: 'Direct escalation to manager', to: '/customer/complaints', icon: MessageSquareWarning, tone: 'from-rose-600 to-red-500' },
  ]

  return (
    <AnimatedPage>
      {/* Hospitality-Grade Resident Welcome Banner */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0C1214]/95 via-[#0F2426]/90 to-[#0F766E]/90 backdrop-blur-xl p-6 sm:p-8 text-white shadow-dock mb-7 border border-white/15"
      >
        <div className="absolute inset-0 bg-architectural-grid opacity-35" />
        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-teal-200">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" /> Resident Self-Service Portal
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome back, {customer.fullName.split(' ')[0]}
            </h1>
            <p className="text-sm text-teal-100/90">
              {property?.name ?? 'My Property'} • <strong>{unit?.unitNumber}</strong>
              {bed ? ` (${bed.bedNumber})` : ''} • {property?.city}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="rounded-2xl bg-black/25 border border-white/15 px-5 py-3.5 backdrop-blur-sm">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-200">
                Outstanding Balance
              </p>
              <p className="mt-1 text-2xl font-extrabold text-white">
                {formatCurrency(customer.outstandingBalance)}
              </p>
              <p className="text-[11px] text-amber-300">Due by {formatDate(customer.nextDueDate)}</p>
            </div>
            <Link to="/customer/pay-rent">
              <Button variant="accent" size="lg" className="w-full h-full sm:h-12 bg-white text-[#0C1214] hover:bg-[#F6F5F1] from-white to-white">
                Pay Rent Now <ArrowRight className="h-4 w-4 icon-hover-nudge" />
              </Button>
            </Link>
          </div>
        </div>
      </motion.div>

      {/* Quick Action Animated Icon Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
        {quickActions.map((qa) => {
          const Icon = qa.icon
          return (
            <Link
              key={qa.label}
              to={qa.to}
              className="group rounded-2xl border border-white/40 dark:border-white/10 bg-white/65 dark:bg-obsidian-900/55 backdrop-blur-xl p-4 shadow-card hover:shadow-card-hover hover:border-[#0F766E]/40 hover:-translate-y-1 transition-all duration-200 flex items-center gap-3.5"
            >
              <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${qa.tone} text-white shadow-sm transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6`}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#0C1214] dark:text-white group-hover:text-[#0F766E] transition-colors truncate">
                  {qa.label}
                </p>
                <p className="text-xs text-[#5C6B73] truncate">{qa.desc}</p>
              </div>
            </Link>
          )
        })}
      </div>

      {/* 4 Resident KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-7">
        <StatCard
          title="My Residence"
          value={property?.name.split(' ').slice(0, 2).join(' ') ?? '—'}
          subtitle={property?.city}
          icon={<Home className="h-5 w-5" />}
          accent="navy"
        />
        <StatCard
          title="My Room / Unit"
          value={unit?.unitNumber ?? '—'}
          subtitle={bed ? `${bed.bedNumber} • ${unit?.category}` : unit?.category}
          icon={<DoorOpen className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          title="Monthly Rent"
          value={formatCurrency(customer.monthlyRent)}
          subtitle={`Deposit: ${formatCurrency(customer.deposit)}`}
          icon={<IndianRupee className="h-5 w-5" />}
          accent="sky"
        />
        <StatCard
          title="Account Status"
          value={customer.outstandingBalance > 0 ? 'Due Soon' : 'All Clear'}
          subtitle={customer.outstandingBalance > 0 ? formatCurrency(customer.outstandingBalance) : 'Zero dues'}
          icon={customer.outstandingBalance > 0 ? <AlertCircle className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
          accent={customer.outstandingBalance > 0 ? 'amber' : 'green'}
        />
      </div>

      {/* Announcements + Payments & Maintenance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <SectionCard
          title="Property Announcements"
          description="Latest notices & advisories from management"
          className="lg:col-span-6"
          action={<Link to="/customer/announcements" className="text-xs font-bold text-[#0F766E] hover:underline">View all</Link>}
        >
          <div className="space-y-3">
            {myAnns.slice(0, 3).map((a) => (
              <div key={a.id} className="group rounded-xl border border-[#ECEAE3] dark:border-slate-800 p-4 hover:border-[#0F766E]/40 transition-colors space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold flex items-center gap-2">
                    <Megaphone className="h-4 w-4 text-[#0F766E] icon-hover-pop" /> {a.title}
                  </p>
                  <span className="text-[11px] font-medium text-[#5C6B73]">{formatDate(a.publishedAt)}</span>
                </div>
                <p className="text-xs text-[#5C6B73] leading-relaxed">{a.content}</p>
              </div>
            ))}
          </div>
        </SectionCard>

        <div className="lg:col-span-6 space-y-6">
          <SectionCard
            title="Last Payment Receipt"
            action={<Link to="/customer/payments" className="text-xs font-bold text-[#0F766E] hover:underline">All History</Link>}
          >
            {lastTxn ? (
              <div className="flex items-center justify-between rounded-xl bg-white/50 dark:bg-white/5 border border-white/40 dark:border-white/10 backdrop-blur-md p-4">
                <div>
                  <p className="text-xl font-extrabold text-[#0F766E] dark:text-teal-300">{formatCurrency(lastTxn.amount)}</p>
                  <p className="text-xs text-[#5C6B73] mt-0.5">{lastTxn.receiptNumber} • {formatDate(lastTxn.paidAt)} via {lastTxn.method}</p>
                </div>
                <StatusBadge status={lastTxn.status} />
              </div>
            ) : (
              <p className="text-xs text-[#5C6B73]">No payments recorded yet.</p>
            )}
          </SectionCard>

          <SectionCard
            title="Active Maintenance Tickets"
            action={<Link to="/customer/maintenance" className="text-xs font-bold text-[#0F766E] hover:underline">Manage</Link>}
          >
            <div className="space-y-2.5">
              {myMaint.slice(0, 3).map((m) => (
                <div key={m.id} className="group flex items-center justify-between rounded-xl border border-[#ECEAE3] dark:border-slate-800 p-3.5 text-xs hover:border-[#0F766E]/40 transition-colors">
                  <div className="flex items-center gap-2.5">
                    <Wrench className="h-4 w-4 text-[#0F766E] icon-hover-pop" />
                    <div>
                      <p className="font-bold text-[#0C1214] dark:text-white">{m.title}</p>
                      <p className="text-[#5C6B73]">{m.ticketNumber} • {m.assignedTechnician ?? 'Awaiting technician'}</p>
                    </div>
                  </div>
                  <StatusBadge status={m.status} />
                </div>
              ))}
              {myMaint.length === 0 && (
                <p className="text-xs text-[#5C6B73]">No open maintenance requests.</p>
              )}
            </div>
          </SectionCard>
        </div>
      </div>

      {/* Lease Footer Strip */}
      <div className="mt-6 rounded-2xl border border-white/40 dark:border-white/10 bg-white/65 dark:bg-obsidian-900/55 backdrop-blur-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs shadow-card">
        <span className="flex items-center gap-2 text-[#5C6B73]">
          <Calendar className="h-4 w-4 text-[#0F766E]" />
          Agreement: <strong className="text-[#0C1214] dark:text-white">{formatDate(customer.agreementStartDate)}</strong> to{' '}
          <strong className="text-[#0C1214] dark:text-white">{formatDate(customer.agreementEndDate)}</strong> • Security Deposit:{' '}
          <strong className="text-[#0C1214] dark:text-white">{formatCurrency(customer.deposit)}</strong>
        </span>
        <Link to="/customer/documents" className="inline-flex items-center gap-1.5 font-bold text-[#0F766E] hover:underline">
          <FileText className="h-3.5 w-3.5" /> Open Document Vault →
        </Link>
      </div>
    </AnimatedPage>
  )
}
