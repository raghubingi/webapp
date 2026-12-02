import * as React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Layers,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
  BarChart3,
  Clock,
  KeyRound,
} from 'lucide-react'
import { Button } from '@/components/common/Button'
import { PROPERTY_TYPE_LIST } from '@/utils/propertyTypeConfig'
import { SEED_SUBSCRIPTION_PLANS } from '@/services/mock/seedData'
import { formatCurrency } from '@/utils/formatters'
import { cn } from '@/utils/cn'

const FEATURES = [
  {
    icon: Layers,
    title: 'Dynamic Multi-Property Hierarchy',
    desc: 'Automatically adapts between PG Beds, Apartment Flats, Gated Community Blocks, and Commercial Office Suites.',
  },
  {
    icon: Users,
    title: 'Tenant Onboarding & KYC',
    desc: 'Digital move-in workflows, agreement tracking, deposit management, and instant room or bed allocation.',
  },
  {
    icon: CreditCard,
    title: 'Automated Rent & Receipting',
    desc: 'Monthly invoicing, overdue alerts, simulated online rent payments, and downloadable PDF-ready receipts.',
  },
  {
    icon: Wrench,
    title: 'Maintenance & Complaint Desk',
    desc: 'End-to-end ticket lifecycle from resident submission to technician assignment and real-time resolution logs.',
  },
  {
    icon: ShieldCheck,
    title: 'Strict Role-Based Access',
    desc: 'Unified design system with isolated portals for Super Admins, Property Managers, and Residents.',
  },
  {
    icon: BarChart3,
    title: 'Enterprise Analytics & Exports',
    desc: 'Live occupancy gauges, monthly revenue charts, pending rent reports, and one-click CSV data exports.',
  },
]

const TESTIMONIALS = [
  {
    name: 'Suresh Menon (Demo Testimonial)',
    role: 'Founder, UrbanNest PG Network • Bengaluru',
    quote:
      'Managing 450+ PG beds across 6 buildings used to require four spreadsheets. PropMaster unified bed allocation, rent collection, and maintenance in one clean dashboard.',
  },
  {
    name: 'Kavitha Nair (Demo Testimonial)',
    role: 'Estate Director, Skyline Grand Residences • Hyderabad',
    quote:
      'Our residents love paying monthly CAM and raising complaints from their portal, while managers resolve issues 3x faster with full transparency.',
  },
  {
    name: 'Rajiv Malhotra (Demo Testimonial)',
    role: 'VP Leasing, Apex Commercial Realty • Gurugram',
    quote:
      'Having PG accommodations, residential apartments, and commercial office leases inside a single SaaS platform is a game-changer for multi-asset portfolios.',
  },
]

const FAQS = [
  {
    q: 'Does PropMaster support both bed-level PG properties and commercial office leases?',
    a: 'Yes. PropMaster includes a dynamic Property Type Engine. PG, Hostel, and Co-living properties unlock Bed Management and sharing tiers, while Apartments, Gated Communities, Commercial Buildings, and Office Spaces adapt to Flats, CAM charges, and Corporate Leases.',
  },
  {
    q: 'How are Super Admin, Manager, and Customer portals separated?',
    a: 'All three roles share one consistent enterprise design system, while strict role-based routing ensures Managers only access assigned properties and Customers only see their own unit, invoices, and tickets.',
  },
  {
    q: 'Is this frontend ready for .NET Web API and SQL Server?',
    a: 'Yes. All domain models, typed service interfaces, and state boundaries are cleanly separated from UI components so you can plug in ASP.NET Core Web API, SQL Server, JWT auth, and FCM push notifications without rewriting the UI.',
  },
  {
    q: 'How can I test all three roles right now?',
    a: 'Click "Live Demo" in the header or use the pre-filled demo credentials on the Login page (password: Demo@123). All changes persist in your browser localStorage.',
  },
]

export function LandingPage() {
  const [openFaq, setOpenFaq] = React.useState<number | null>(0)
  const [billing, setBilling] = React.useState<'monthly' | 'yearly'>('monthly')
  const [highlightedSection, setHighlightedSection] = React.useState<string | null>(null)
  const flashTimerRef = React.useRef<number | null>(null)

  const scrollToSection = React.useCallback((id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setHighlightedSection(id)
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current)
    flashTimerRef.current = window.setTimeout(() => {
      setHighlightedSection(null)
    }, 1100)
  }, [])

  React.useEffect(() => {
    const hash = window.location.hash.replace('#', '')
    if (hash) {
      const timer = window.setTimeout(() => scrollToSection(hash), 120)
      return () => window.clearTimeout(timer)
    }
  }, [scrollToSection])

  React.useEffect(() => {
    return () => {
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current)
    }
  }, [])

  const sectionAnchors = [
    { id: 'property-types', label: 'Property Types' },
    { id: 'features', label: 'Features' },
    { id: 'benefits', label: 'Benefits' },
    { id: 'pricing', label: 'Pricing' },
    { id: 'testimonials', label: 'Stories' },
    { id: 'faq', label: 'FAQ' },
  ]

  return (
    <div className="bg-transparent">
      {/* Architectural Obsidian & Emerald Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0C1214]/95 via-[#0F1E21]/90 to-[#0B2B26]/95 backdrop-blur-xl text-white border-b border-white/10">
        <div className="absolute inset-0 bg-architectural-grid opacity-45" />
        <div className="absolute right-0 top-0 h-[420px] w-[420px] rounded-full bg-[#14B8A6]/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7 space-y-6"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/15 backdrop-blur-md px-3.5 py-1 text-xs font-bold text-teal-200">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" /> Enterprise Property Operations Platform
              </span>
              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.12]">
                One Centralized SaaS for Every{' '}
                <span className="bg-gradient-to-r from-[#2DD4BF] to-[#FBBF24] bg-clip-text text-transparent">
                  Property Portfolio
                </span>
              </h1>
              <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                Manage PGs, Hostels, Apartments, Gated Communities, Co-living Spaces, Commercial Buildings, and Office Spaces from a single unified platform — with dedicated Super Admin, Manager, and Resident portals.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link to="/demo-roles">
                  <Button variant="accent" size="lg">
                    Explore Interactive Demo <ArrowRight className="h-4 w-4 icon-hover-nudge" />
                  </Button>
                </Link>
                <a
                  href="#pricing"
                  onClick={(e) => {
                    e.preventDefault()
                    scrollToSection('pricing')
                  }}
                >
                  <Button
                    variant="outline"
                    size="lg"
                    className="border-white/25 bg-white/10 backdrop-blur-md text-white hover:bg-white/20 hover:text-white"
                  >
                    View Plans &amp; Pricing
                  </Button>
                </a>
                <Link to="/login">
                  <Button
                    variant="outline"
                    size="lg"
                    className="border-white/20 bg-white/5 backdrop-blur-md text-white hover:bg-white/15 hover:text-white"
                  >
                    Sign In
                  </Button>
                </Link>
              </div>
              {/* Quick Section Jump Pills with Smooth Scroll + Flash Cue */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {sectionAnchors.map((sec) => (
                  <a
                    key={sec.id}
                    href={`#${sec.id}`}
                    onClick={(e) => {
                      e.preventDefault()
                      scrollToSection(sec.id)
                    }}
                    className="rounded-full border border-white/15 bg-white/[0.07] backdrop-blur-md px-3 py-1 text-[11px] font-semibold text-teal-100 hover:bg-teal-500/25 hover:border-teal-300/40 hover:text-white transition-all"
                  >
                    {sec.label}
                  </a>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-6 pt-6 border-t border-white/10 max-w-lg">
                <div>
                  <p className="text-2xl font-extrabold text-white">7 Types</p>
                  <p className="text-xs text-slate-300">Dynamic Property Models</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-white">3 Portals</p>
                  <p className="text-xs text-slate-300">Admin, Manager, Tenant</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-white">100%</p>
                  <p className="text-xs text-slate-300">Live LocalStorage Sync</p>
                </div>
              </div>
            </motion.div>

            {/* Executive Glassmorphic Preview Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="lg:col-span-5"
            >
              <div className="rounded-3xl border border-white/15 bg-white/[0.06] p-6 backdrop-blur-xl shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  </div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-teal-300">Live Portfolio Snapshot</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-white/10 p-4 border border-white/10">
                    <p className="text-[11px] text-slate-300 font-medium">Portfolio Occupancy</p>
                    <p className="mt-1 text-2xl font-extrabold text-white">92.4%</p>
                    <p className="mt-1 text-[11px] font-bold text-emerald-300">+4.2% this month</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-4 border border-white/10">
                    <p className="text-[11px] text-slate-300 font-medium">Monthly Rent Volume</p>
                    <p className="mt-1 text-2xl font-extrabold text-white">₹34.8L</p>
                    <p className="mt-1 text-[11px] font-bold text-amber-300">96% on-time rate</p>
                  </div>
                </div>

                <div className="rounded-2xl bg-white/10 p-4 border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">UrbanNest Luxury PG</span>
                    <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                      95% Occupied
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-white/15 overflow-hidden">
                    <div className="h-full w-[95%] rounded-full bg-gradient-to-r from-[#14B8A6] to-[#34D399]" />
                  </div>
                  <div className="flex items-center justify-between text-xs pt-1.5">
                    <span className="font-semibold text-white">Skyline Grand Residences</span>
                    <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                      88% Occupied
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-white/15 overflow-hidden">
                    <div className="h-full w-[88%] rounded-full bg-gradient-to-r from-[#F59E0B] to-[#FBBF24]" />
                  </div>
                </div>

                <Link
                  to="/demo-roles"
                  className="group flex items-center justify-between rounded-2xl bg-gradient-to-r from-[#0F766E] to-[#14B8A6] px-4 py-3.5 text-xs font-bold text-white shadow-lg hover:brightness-110 transition-all"
                >
                  <span>Experience Admin, Manager &amp; Customer Portals</span>
                  <ArrowRight className="h-4 w-4 icon-hover-nudge" />
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Supported Property Types */}
      <section
        id="property-types"
        className={cn(
          'scroll-mt-20 mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 rounded-3xl transition-all duration-500',
          highlightedSection === 'property-types' && 'ring-2 ring-[#14B8A6]/70 bg-teal-500/[0.06] shadow-[0_0_45px_-10px_rgba(20,184,166,0.45)] page-flash-sweep'
        )}
      >
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#0F766E] dark:text-teal-300">
            Multi-Asset Architecture
          </span>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0C1214] dark:text-white">
            Built for 7 Distinct Property Types
          </h2>
          <p className="mt-3 text-sm text-[#5C6B73] dark:text-slate-300">
            PropMaster dynamically adapts terminology, unit hierarchies, and workflows to match how each real estate vertical operates.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PROPERTY_TYPE_LIST.map((pt) => (
            <motion.div
              key={pt.code}
              whileHover={{ y: -5 }}
              className="group rounded-2xl border border-white/40 dark:border-white/10 bg-white/65 dark:bg-obsidian-900/55 backdrop-blur-xl p-5 shadow-card hover:shadow-card-hover hover:border-[#0F766E]/40 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#0C1214] to-[#0F766E] text-white shadow-sm transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
                  <Building2 className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-[#0C1214] dark:text-white">{pt.name}</h3>
                <p className="mt-1.5 text-xs text-[#5C6B73] dark:text-slate-300 leading-relaxed">{pt.description}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/40 dark:border-white/10 flex flex-wrap gap-1.5">
                {pt.hierarchy.map((step) => (
                  <span
                    key={step}
                    className="rounded-md bg-[#F0FDFA]/80 dark:bg-teal-950/60 border border-[#CCFBF1]/70 dark:border-teal-800/50 px-2 py-0.5 text-[10px] font-bold text-[#0F766E] dark:text-teal-300"
                  >
                    {step}
                  </span>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Core Features */}
      <section
        id="features"
        className={cn(
          'scroll-mt-20 border-y border-white/40 dark:border-white/10 bg-white/35 dark:bg-obsidian-900/35 backdrop-blur-md py-20 transition-all duration-500',
          highlightedSection === 'features' && 'ring-2 ring-[#14B8A6]/70 bg-teal-500/[0.08] shadow-[0_0_45px_-10px_rgba(20,184,166,0.45)] page-flash-sweep'
        )}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#0F766E] dark:text-teal-300">
              Enterprise Capabilities
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0C1214] dark:text-white">
              Everything Needed to Run Operations at Scale
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon
              return (
                <div
                  key={f.title}
                  className="group rounded-2xl border border-white/40 dark:border-white/10 bg-white/60 dark:bg-obsidian-900/55 backdrop-blur-xl p-6 hover:bg-white/80 dark:hover:bg-obsidian-900/75 hover:border-[#0F766E]/40 hover:shadow-card-hover hover:-translate-y-1 transition-all"
                >
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#0F766E] to-[#14B8A6] text-white shadow-sm transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-[#0C1214] dark:text-white">{f.title}</h3>
                  <p className="mt-2 text-sm text-[#5C6B73] dark:text-slate-300 leading-relaxed">{f.desc}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Platform Benefits */}
      <section
        id="benefits"
        className={cn(
          'scroll-mt-20 mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 rounded-3xl transition-all duration-500',
          highlightedSection === 'benefits' && 'ring-2 ring-[#14B8A6]/70 bg-teal-500/[0.06] shadow-[0_0_45px_-10px_rgba(20,184,166,0.45)] page-flash-sweep'
        )}
      >
        <div className="rounded-3xl border border-white/15 bg-gradient-to-br from-[#0C1214]/95 via-[#0F2426]/90 to-[#0F766E]/90 backdrop-blur-xl p-8 sm:p-12 text-white grid grid-cols-1 lg:grid-cols-3 gap-8 shadow-dock">
          <div className="space-y-2.5">
            <Clock className="h-7 w-7 text-[#2DD4BF]" />
            <h3 className="text-lg font-bold">70% Faster Rent Reconciliation</h3>
            <p className="text-sm text-slate-300">
              Automated invoice cycles, instant receipt previews, and real-time pending rent tracking eliminate manual follow-ups.
            </p>
          </div>
          <div className="space-y-2.5">
            <KeyRound className="h-7 w-7 text-amber-400" />
            <h3 className="text-lg font-bold">Zero Leakage Across Portals</h3>
            <p className="text-sm text-slate-300">
              When a tenant raises a complaint or pays rent, Manager and Super Admin dashboards update instantaneously.
            </p>
          </div>
          <div className="space-y-2.5">
            <ShieldCheck className="h-7 w-7 text-[#2DD4BF]" />
            <h3 className="text-lg font-bold">Ready for .NET &amp; SQL Server</h3>
            <p className="text-sm text-slate-300">
              Clean service interfaces and modular feature folders allow drop-in backend API integration without UI rewrites.
            </p>
          </div>
        </div>
      </section>

      {/* Pricing Plans */}
      <section
        id="pricing"
        className={cn(
          'scroll-mt-20 mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 rounded-3xl transition-all duration-500',
          highlightedSection === 'pricing' && 'ring-2 ring-[#14B8A6]/70 bg-teal-500/[0.06] shadow-[0_0_45px_-10px_rgba(20,184,166,0.45)] page-flash-sweep'
        )}
      >
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#0F766E] dark:text-teal-300">Transparent SaaS Pricing</span>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0C1214] dark:text-white">
            Plans That Scale With Your Portfolio
          </h2>
          <div className="mt-5 inline-flex rounded-xl border border-white/40 dark:border-white/10 bg-white/65 dark:bg-obsidian-900/55 backdrop-blur-xl p-1">
            <button
              onClick={() => setBilling('monthly')}
              className={cn(
                'rounded-lg px-4 py-1.5 text-xs font-bold transition-colors',
                billing === 'monthly' ? 'bg-[#0C1214] dark:bg-[#0F766E] text-white' : 'text-[#5C6B73] dark:text-slate-300'
              )}
            >
              Monthly Billing
            </button>
            <button
              onClick={() => setBilling('yearly')}
              className={cn(
                'rounded-lg px-4 py-1.5 text-xs font-bold transition-colors',
                billing === 'yearly' ? 'bg-[#0C1214] dark:bg-[#0F766E] text-white' : 'text-[#5C6B73] dark:text-slate-300'
              )}
            >
              Annual (Save 17%)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {SEED_SUBSCRIPTION_PLANS.map((plan) => (
            <div
              key={plan.id}
              className={cn(
                'rounded-2xl border p-7 bg-white/65 dark:bg-obsidian-900/55 backdrop-blur-xl flex flex-col justify-between transition-all hover:-translate-y-1',
                plan.isPopular
                  ? 'border-[#0F766E] ring-2 ring-[#0F766E]/25 shadow-card-hover'
                  : 'border-white/40 dark:border-white/10 shadow-card'
              )}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-[#0C1214] dark:text-white">{plan.name}</h3>
                  {plan.isPopular && (
                    <span className="rounded-full bg-[#F0FDFA]/80 dark:bg-teal-950/60 border border-[#CCFBF1]/70 dark:border-teal-800/50 px-2.5 py-0.5 text-[11px] font-bold text-[#0F766E] dark:text-teal-300">
                      Most Popular
                    </span>
                  )}
                </div>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-[#0C1214] dark:text-white">
                    {formatCurrency(billing === 'monthly' ? plan.priceMonthly : plan.priceYearly)}
                  </span>
                  <span className="text-xs text-[#5C6B73] dark:text-slate-300">/{billing === 'monthly' ? 'month' : 'year'}</span>
                </div>
                <ul className="mt-6 space-y-2.5 text-sm">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0F766E] dark:text-teal-400 mt-0.5" />
                      <span className="text-xs text-[#5C6B73] dark:text-slate-300">{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link to="/register" className="mt-8 block">
                <Button variant={plan.isPopular ? 'accent' : 'outline'} className="w-full">
                  Get Started with {plan.name}
                </Button>
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Demo Testimonials */}
      <section
        id="testimonials"
        className={cn(
          'scroll-mt-20 border-y border-white/40 dark:border-white/10 bg-white/35 dark:bg-obsidian-900/35 backdrop-blur-md py-20 transition-all duration-500',
          highlightedSection === 'testimonials' && 'ring-2 ring-[#14B8A6]/70 bg-teal-500/[0.08] shadow-[0_0_45px_-10px_rgba(20,184,166,0.45)] page-flash-sweep'
        )}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#0F766E] dark:text-teal-300">
              Demo Customer Stories
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0C1214] dark:text-white">
              Trusted by Multi-Asset Operators
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/65 dark:bg-obsidian-900/55 backdrop-blur-xl p-6 shadow-card">
                <p className="text-sm text-[#11181C] dark:text-slate-100 leading-relaxed">“{t.quote}”</p>
                <div className="mt-5 border-t border-white/40 dark:border-white/10 pt-4">
                  <p className="text-xs font-bold text-[#0F766E] dark:text-teal-300">{t.name}</p>
                  <p className="text-[11px] text-[#5C6B73] dark:text-slate-400">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section
        id="faq"
        className={cn(
          'scroll-mt-20 mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:px-8 rounded-3xl transition-all duration-500',
          highlightedSection === 'faq' && 'ring-2 ring-[#14B8A6]/70 bg-teal-500/[0.06] shadow-[0_0_45px_-10px_rgba(20,184,166,0.45)] page-flash-sweep'
        )}
      >
        <h2 className="text-center text-3xl font-extrabold tracking-tight text-[#0C1214] dark:text-white mb-10">
          Frequently Asked Questions
        </h2>
        <div className="space-y-3">
          {FAQS.map((item, idx) => (
            <div key={item.q} className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/65 dark:bg-obsidian-900/55 backdrop-blur-xl overflow-hidden shadow-card">
              <button
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-bold text-[#0C1214] dark:text-white"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={cn('h-4 w-4 text-[#0F766E] dark:text-teal-300 transition-transform', openFaq === idx && 'rotate-180')}
                />
              </button>
              {openFaq === idx && (
                <div className="border-t border-white/40 dark:border-white/10 px-5 py-4 text-sm text-[#5C6B73] dark:text-slate-300 leading-relaxed">
                  {item.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
