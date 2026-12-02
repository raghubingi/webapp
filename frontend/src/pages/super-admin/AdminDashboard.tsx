import * as React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Building2,
  UserCheck,
  Users,
  Package,
  IndianRupee,
  Clock,
  ArrowUpRight,
  CheckCircle2,
  Activity,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Cell,
} from 'recharts'
import { AnimatedPage } from '@/components/common/AnimatedPage'
import { StatCard, SectionCard } from '@/components/cards/StatCard'
import { StatusBadge, PropertyTypeBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/common/Button'
import { useAppStore } from '@/store/useAppStore'
import { useAuthStore } from '@/store/useAuthStore'
import { adminApi } from '@/services/api/adminApi'
import { ApiError } from '@/services/api/client'
import { formatCurrency, formatDate, formatDateTime } from '@/utils/formatters'
import { PROPERTY_TYPE_CONFIGS } from '@/utils/propertyTypeConfig'
import { toast } from 'sonner'

const REVENUE_SERIES = [
  { month: 'Jun', subscriptions: 185000, rentVolume: 1420000 },
  { month: 'Jul', subscriptions: 210000, rentVolume: 1680000 },
  { month: 'Aug', subscriptions: 245000, rentVolume: 1890000 },
  { month: 'Sep', subscriptions: 268000, rentVolume: 2150000 },
  { month: 'Oct', subscriptions: 312000, rentVolume: 2380000 },
  { month: 'Nov', subscriptions: 365000, rentVolume: 2740000 },
]

const BAR_COLORS = ['#0C1214', '#0F766E', '#14B8A6', '#D97706', '#059669', '#0E7490', '#334155']

export function AdminDashboard() {
  const { properties, managers, customers, subscriptions, transactions, auditLogs, updatePropertyStatus } =
    useAppStore()

  React.useEffect(() => {
    const token = useAuthStore.getState().accessToken
    if (!token) return
    let active = true
    Promise.allSettled([
      adminApi.getProperties(),
      adminApi.getManagers(),
      adminApi.getCustomers(),
      adminApi.getSubscriptions(),
      adminApi.getTransactions(),
      adminApi.getAuditLogs(),
    ]).then(([propsRes, mgrsRes, custsRes, subsRes, txnsRes, logsRes]) => {
      if (!active) return
      useAppStore.setState((state) => ({
        properties: propsRes.status === 'fulfilled' ? propsRes.value : state.properties,
        managers: mgrsRes.status === 'fulfilled' ? mgrsRes.value : state.managers,
        customers: custsRes.status === 'fulfilled' ? custsRes.value : state.customers,
        subscriptions: subsRes.status === 'fulfilled' ? subsRes.value : state.subscriptions,
        transactions: txnsRes.status === 'fulfilled' ? txnsRes.value : state.transactions,
        auditLogs: logsRes.status === 'fulfilled' ? logsRes.value : state.auditLogs,
      }))
    })
    return () => {
      active = false
    }
  }, [])

  const handleApproveProperty = async (id: string, name: string) => {
    const token = useAuthStore.getState().accessToken
    if (token) {
      try {
        const updated = await adminApi.updatePropertyStatus(id, 'Active')
        useAppStore.setState((state) => ({
          properties: state.properties.map((item) => (item.id === id ? updated : item)),
        }))
        toast.success(`Approved ${name}`)
        return
      } catch (err) {
        if (err instanceof ApiError) {
          toast.error(err.message)
          return
        }
      }
    }
    updatePropertyStatus(id, 'Active')
    toast.success(`Approved ${name}`)
  }

  const totalRevenue = React.useMemo(
    () => transactions.filter((t) => t.status === 'Paid').reduce((sum, t) => sum + t.amount, 0),
    [transactions]
  )
  const pendingApprovals = properties.filter((p) => p.status === 'Pending Approval')
  const activeSubs = subscriptions.filter((s) => s.status === 'Active' || s.status === 'Expiring Soon').length

  const propertyDistribution = React.useMemo(() => {
    const counts: Record<string, number> = {}
    properties.forEach((p) => {
      const label = PROPERTY_TYPE_CONFIGS[p.type]?.name || p.type
      counts[label] = (counts[label] || 0) + 1
    })
    return Object.entries(counts).map(([name, count]) => ({ name: name.replace(' Accommodation', ''), count }))
  }, [properties])

  return (
    <AnimatedPage>
      {/* Executive Command Hero Banner */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0C1214]/95 via-[#0F2426]/90 to-[#0F766E]/90 backdrop-blur-xl p-6 sm:p-8 text-white shadow-dock mb-7 border border-white/15"
      >
        <div className="absolute inset-0 bg-architectural-grid opacity-45" />
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#14B8A6]/20 blur-3xl" />

        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-teal-300">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" /> Super Admin Command Center
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Global SaaS Portfolio Overview
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Monitor multi-vertical properties, approve new registrations, track recurring subscription revenue, and govern platform-wide operations in real time.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <div className="rounded-2xl bg-white/[0.07] border border-white/15 px-5 py-3.5 backdrop-blur-sm">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-200 flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-400" /> Settled Platform Volume
              </p>
              <p className="mt-1 text-2xl font-extrabold text-white">{formatCurrency(totalRevenue)}</p>
            </div>
            <div className="flex flex-col gap-2">
              <Link to="/admin/properties">
                <Button variant="accent" className="w-full">
                  Manage Properties <ArrowUpRight className="h-4 w-4 icon-hover-nudge" />
                </Button>
              </Link>
              <Link to="/admin/reports">
                <Button
                  variant="outline"
                  className="w-full border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                >
                  Executive Reports
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </motion.div>

      {/* 6-Card Animated KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6 mb-7">
        <StatCard
          title="Total Properties"
          value={properties.length}
          subtitle={`${properties.filter((p) => p.status === 'Active').length} active`}
          icon={<Building2 className="h-5 w-5" />}
          accent="navy"
        />
        <StatCard
          title="Total Managers"
          value={managers.length}
          subtitle={`${managers.filter((m) => m.status === 'Active').length} active`}
          icon={<UserCheck className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          title="Total Customers"
          value={customers.length}
          subtitle="Across 7 verticals"
          icon={<Users className="h-5 w-5" />}
          accent="sky"
        />
        <StatCard
          title="Subscriptions"
          value={activeSubs}
          subtitle={`${subscriptions.filter((s) => s.status === 'Expiring Soon').length} renewing soon`}
          icon={<Package className="h-5 w-5" />}
          accent="green"
        />
        <StatCard
          title="Revenue"
          value={formatCurrency(totalRevenue)}
          trend={{ value: '+14.8%', positive: true }}
          icon={<IndianRupee className="h-5 w-5" />}
          accent="green"
        />
        <StatCard
          title="Pending Review"
          value={pendingApprovals.length}
          subtitle="Awaiting approval"
          icon={<Clock className="h-5 w-5" />}
          accent="amber"
        />
      </div>

      {/* Bento Analytics Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 mb-7">
        <SectionCard
          title="Platform Subscription Revenue"
          description="Monthly recurring SaaS collections across all property tiers (INR)"
          className="lg:col-span-7"
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={REVENUE_SERIES} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="emeraldRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0F766E" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#0F766E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E3DC" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#5C6B73' }} />
                <YAxis tick={{ fontSize: 12, fill: '#5C6B73' }} tickFormatter={(v) => `₹${v / 1000}k`} />
                <Tooltip formatter={(val: unknown) => formatCurrency(Number(val))} />
                <Area
                  type="monotone"
                  dataKey="subscriptions"
                  name="Subscription Revenue"
                  stroke="#0F766E"
                  strokeWidth={3}
                  fill="url(#emeraldRevGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard
          title="Portfolio by Property Vertical"
          description="Asset mix across PG, Hostels, Flats, Communities & Offices"
          className="lg:col-span-5"
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={propertyDistribution} layout="vertical" margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E3DC" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#5C6B73' }} />
                <YAxis type="category" dataKey="name" width={115} tick={{ fontSize: 11, fill: '#11181C' }} />
                <Tooltip />
                <Bar dataKey="count" name="Properties" radius={[0, 8, 8, 0]} barSize={20}>
                  {propertyDistribution.map((_, i) => (
                    <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      {/* 3-Column Operations Deck */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <SectionCard
          title="Property Approval Queue"
          description="Approve new properties directly into live operations"
          className="lg:col-span-5"
          action={
            <Link to="/admin/properties" className="text-xs font-bold text-[#0F766E] hover:underline flex items-center gap-1">
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <div className="space-y-3">
            {properties.slice(0, 5).map((p) => (
              <div
                key={p.id}
                className="group flex items-center justify-between gap-3 rounded-xl border border-white/40 dark:border-white/10 bg-white/40 dark:bg-white/5 p-3.5 hover:border-[#0F766E]/40 hover:bg-white/70 dark:hover:bg-white/10 transition-all"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0C1214] dark:text-white truncate">{p.name}</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <PropertyTypeBadge type={p.type} />
                    <span className="text-xs text-[#5C6B73]">{p.city}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {p.status === 'Pending Approval' ? (
                    <Button
                      size="sm"
                      variant="success"
                      onClick={() => void handleApproveProperty(p.id, p.name)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </Button>
                  ) : (
                    <StatusBadge status={p.status} />
                  )}
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Live Ledger Feed"
          description="Latest rent & SaaS settlements"
          className="lg:col-span-4"
          action={
            <Link to="/admin/transactions" className="text-xs font-bold text-[#0F766E] hover:underline">
              Full Ledger
            </Link>
          }
        >
          <div className="space-y-3">
            {transactions.slice(0, 5).map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-2 border-b border-[#ECEAE3] dark:border-slate-800 pb-3 last:border-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#11181C] dark:text-white truncate">{t.payerName}</p>
                  <p className="text-[11px] text-[#5C6B73]">
                    {t.type} • {formatDate(t.paidAt)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-extrabold text-[#0F766E] dark:text-teal-300">{formatCurrency(t.amount)}</p>
                  <StatusBadge status={t.status} className="mt-0.5 text-[10px] px-2 py-0" />
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Audit Stream"
          description="Recent governance events"
          className="lg:col-span-3"
          action={
            <Link to="/admin/audit-logs" className="text-xs font-bold text-[#0F766E] hover:underline">
              Logs
            </Link>
          }
        >
          <div className="space-y-3.5">
            {auditLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="group flex items-start gap-2.5">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F0FDFA] text-[#0F766E] dark:bg-teal-950/50 dark:text-teal-300">
                  <Activity className="h-3.5 w-3.5 icon-hover-pop" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#11181C] dark:text-slate-100 leading-snug">
                    <span className="font-bold">{log.action}</span> — {log.target}
                  </p>
                  <p className="text-[10px] text-[#5C6B73] mt-0.5">
                    {log.actorName} • {formatDateTime(log.timestamp)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </AnimatedPage>
  )
}
