import * as React from 'react'
import { Link } from 'react-router-dom'
import { Building2, CheckCircle2, Mail, MapPin, Phone, Send, ShieldCheck, Layers, Users, BarChart3 } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { FormField, Input, Select, Textarea } from '@/components/common/Input'
import { PROPERTY_TYPE_LIST } from '@/utils/propertyTypeConfig'
import { SEED_SUBSCRIPTION_PLANS } from '@/services/mock/seedData'
import { formatCurrency } from '@/utils/formatters'
import { toast } from 'sonner'

export function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8 space-y-12">
      <div className="space-y-4">
        <span className="text-xs font-bold uppercase tracking-wider text-[#0F766E] dark:text-teal-300">About PropMaster</span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0C1214] dark:text-white">
          Centralizing Modern Property Operations
        </h1>
        <p className="text-base text-[#5C6B73] dark:text-slate-300 leading-relaxed max-w-3xl">
          PropMaster is designed for real estate operators, PG chains, hostel networks, gated community committees, and commercial facility managers who want one enterprise-grade operating system instead of fragmented spreadsheets.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { icon: Layers, title: 'Unified Architecture', desc: 'One design system and data model powering 7 distinct property verticals.' },
          { icon: Users, title: 'Role Clarity', desc: 'Super Admin governance, Manager daily operations, and Resident self-service.' },
          { icon: ShieldCheck, title: 'Enterprise Ready', desc: 'Engineered with typed service boundaries for .NET Web API & SQL Server.' },
        ].map((item) => (
          <div key={item.title} className="rounded-xl border border-white/40 dark:border-white/10 bg-white/65 dark:bg-obsidian-900/55 backdrop-blur-xl p-6 shadow-card">
            <item.icon className="h-6 w-6 text-[#0F766E] dark:text-teal-300 mb-3" />
            <h3 className="font-semibold text-[#0C1214] dark:text-white">{item.title}</h3>
            <p className="mt-2 text-sm text-[#5C6B73] dark:text-slate-300">{item.desc}</p>
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-white/15 bg-gradient-to-br from-[#0C1214]/90 to-[#0B2B26]/90 backdrop-blur-xl p-8 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-dock">
        <div>
          <h2 className="text-xl font-bold">Experience All Three Portals Live</h2>
          <p className="text-sm text-slate-300 mt-1">Switch seamlessly between Super Admin, Manager, and Customer demo accounts.</p>
        </div>
        <Link to="/demo-roles">
          <Button variant="accent">Launch Demo</Button>
        </Link>
      </div>
    </div>
  )
}

export function FeaturesPage() {
  const modules = [
    { group: 'Super Admin Governance', items: ['Global Property Approval & Suspension', 'Property Type Rules Engine', 'Manager Creation & Assignment', 'Subscription Plan & Renewal Control', 'Platform Revenue & Audit Logs'] },
    { group: 'Manager Daily Operations', items: ['Buildings, Floors, Rooms/Flats & Beds', 'Tenant Onboarding & KYC Preview', 'Booking & Live Occupancy Allocation', 'Rent Collection & Receipt Generation', 'Maintenance, Complaints, Visitors & Notices'] },
    { group: 'Customer Self-Service', items: ['My Property, Room & Bed Details', 'Simulated Online Rent Payment', 'Instant Demo Receipt Downloads', 'Maintenance & Complaint Tracking', 'Expected Visitor Passes & Document Vault'] },
  ]
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 space-y-12">
      <div className="max-w-2xl space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-[#0F766E] dark:text-teal-300">Platform Modules</span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0C1214] dark:text-white">Complete End-to-End Feature Suite</h1>
        <p className="text-sm text-[#5C6B73] dark:text-slate-300">Every role receives dedicated workflows built on the exact same high-contrast enterprise design system.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {modules.map((m) => (
          <div key={m.group} className="rounded-xl border border-white/40 dark:border-white/10 bg-white/65 dark:bg-obsidian-900/55 backdrop-blur-xl p-6 shadow-card space-y-4">
            <div className="flex items-center gap-2 text-[#0C1214] dark:text-white">
              <BarChart3 className="h-5 w-5 text-[#0F766E] dark:text-teal-300" />
              <h2 className="font-bold">{m.group}</h2>
            </div>
            <ul className="space-y-2.5">
              {m.items.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm text-[#5C6B73] dark:text-slate-300">
                  <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}

export function PropertyTypesPublicPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 space-y-10">
      <div className="max-w-2xl space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-[#0F766E] dark:text-teal-300">Dynamic Property Engine</span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0C1214] dark:text-white">Supported Property Types</h1>
        <p className="text-sm text-[#5C6B73] dark:text-slate-300">Select any property vertical and PropMaster tailors unit structures, bed management, CAM billing, and lease fields automatically.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {PROPERTY_TYPE_LIST.map((pt) => (
          <div key={pt.code} className="rounded-xl border border-white/40 dark:border-white/10 bg-white/65 dark:bg-obsidian-900/55 backdrop-blur-xl p-6 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F0FDFA]/80 dark:bg-teal-950/60 text-[#0F766E] dark:text-teal-300">
                  <Building2 className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-bold text-[#0C1214] dark:text-white">{pt.name}</h2>
              </div>
              <span className="rounded-full bg-green-50/80 dark:bg-emerald-950/50 px-2.5 py-0.5 text-xs font-semibold text-[#16A34A] dark:text-emerald-300">Supported</span>
            </div>
            <p className="text-sm text-[#5C6B73] dark:text-slate-300">{pt.description}</p>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-md bg-white/50 dark:bg-white/5 border border-white/40 dark:border-white/10 px-2.5 py-1 font-medium text-[#0C1214] dark:text-slate-200">
                Hierarchy: {pt.hierarchy.join(' → ')}
              </span>
              {pt.supportsBeds && (
                <span className="rounded-md bg-blue-50/80 dark:bg-teal-950/50 px-2.5 py-1 font-medium text-[#0F766E] dark:text-teal-300">Bed-Level Allocation</span>
              )}
              {pt.supportsLeaseDetails && (
                <span className="rounded-md bg-amber-50/80 dark:bg-amber-950/50 px-2.5 py-1 font-medium text-[#D97706] dark:text-amber-300">Lease &amp; CAM</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function PricingPublicPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 space-y-10">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-[#0F766E] dark:text-teal-300">Pricing Plans</span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0C1214] dark:text-white">Simple, Predictable SaaS Tiers</h1>
        <p className="text-sm text-[#5C6B73] dark:text-slate-300">All plans include Super Admin, Manager, and Resident portals with zero per-tenant surcharges.</p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {SEED_SUBSCRIPTION_PLANS.map((plan) => (
          <div key={plan.id} className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/65 dark:bg-obsidian-900/55 backdrop-blur-xl p-7 shadow-card flex flex-col justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#0C1214] dark:text-white">{plan.name}</h2>
              <p className="mt-3 text-3xl font-extrabold text-[#0C1214] dark:text-white">
                {formatCurrency(plan.priceMonthly)} <span className="text-xs font-normal text-[#5C6B73] dark:text-slate-300">/ month</span>
              </p>
              <p className="text-xs text-[#5C6B73] dark:text-slate-400 mt-1">or {formatCurrency(plan.priceYearly)} billed yearly</p>
              <ul className="mt-6 space-y-2.5">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-xs text-[#5C6B73] dark:text-slate-300">
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0" /> {f}
                  </li>
                ))}
              </ul>
            </div>
            <Link to="/register" className="mt-8 block">
              <Button variant={plan.isPopular ? 'accent' : 'primary'} className="w-full">
                Choose {plan.name}
              </Button>
            </Link>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ContactPage() {
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [type, setType] = React.useState('PG')
  const [message, setMessage] = React.useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !email.trim()) {
      toast.error('Please enter your name and email address.')
      return
    }
    toast.success('Inquiry submitted! Our enterprise sales team will contact you (demo mode).')
    setName('')
    setEmail('')
    setMessage('')
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-5">
          <span className="text-xs font-bold uppercase tracking-wider text-[#0F766E] dark:text-teal-300">Contact Sales</span>
          <h1 className="text-3xl font-extrabold text-[#0C1214] dark:text-white">Let&apos;s Talk About Your Portfolio</h1>
          <p className="text-sm text-[#5C6B73] dark:text-slate-300">Have 10+ properties or custom .NET ERP integration needs? Reach out to our solutions team.</p>
          <div className="space-y-3 pt-2 text-sm text-[#0C1214] dark:text-slate-200">
            <p className="flex items-center gap-2.5"><Mail className="h-4 w-4 text-[#0F766E] dark:text-teal-300" /> sales@propmaster.demo</p>
            <p className="flex items-center gap-2.5"><Phone className="h-4 w-4 text-[#0F766E] dark:text-teal-300" /> +91 80 4568 9000</p>
            <p className="flex items-center gap-2.5"><MapPin className="h-4 w-4 text-[#0F766E] dark:text-teal-300" /> Koramangala, Bengaluru, India</p>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="lg:col-span-7 rounded-2xl border border-white/40 dark:border-white/10 bg-white/65 dark:bg-obsidian-900/55 backdrop-blur-xl p-6 sm:p-8 shadow-card space-y-4">
          <FormField label="Full Name" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rajesh Sharma" />
          </FormField>
          <FormField label="Work Email" required>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="rajesh@company.com" />
          </FormField>
          <FormField label="Primary Property Type">
            <Select value={type} onChange={(e) => setType(e.target.value)}>
              {PROPERTY_TYPE_LIST.map((pt) => (
                <option key={pt.code} value={pt.code}>{pt.name}</option>
              ))}
            </Select>
          </FormField>
          <FormField label="How can we help?">
            <Textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Tell us about your buildings, units, and goals..." />
          </FormField>
          <Button type="submit" variant="primary" className="w-full">
            <Send className="h-4 w-4" /> Send Message
          </Button>
        </form>
      </div>
    </div>
  )
}
