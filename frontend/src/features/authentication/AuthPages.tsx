import * as React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import {
  Building2,
  ShieldAlert,
  Clock,
  ArrowRight,
  KeyRound,
  ShieldCheck,
  UserCheck,
  Users,
  CheckCircle2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  Zap,
  Layers,
  Sun,
  Moon,
} from 'lucide-react'
import { Button } from '@/components/common/Button'
import { FormField, Input, Select } from '@/components/common/Input'
import { useAuthStore } from '@/store/useAuthStore'
import { useThemeStore } from '@/store/useThemeStore'
import { DEMO_PASSWORD } from '@/services/mock/seedData'
import { ROLE_META } from '@/components/layout/navConfig'
import type { UserRole } from '@/types'
import { cn } from '@/utils/cn'
import { toast } from 'sonner'

function AuthCardShell({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-transparent flex flex-col justify-center items-center px-4 py-12">
      <Link to="/" className="group mb-6 flex items-center gap-2.5">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#0C1214] to-[#0F766E] text-white shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
          <Building2 className="h-5 w-5" />
        </div>
        <span className="text-xl font-extrabold tracking-tight text-[#0C1214] dark:text-white">PropMaster SaaS</span>
      </Link>
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md rounded-3xl border border-white/45 dark:border-white/15 bg-white/70 dark:bg-obsidian-900/60 backdrop-blur-2xl p-7 sm:p-8 shadow-card-hover"
      >
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-extrabold text-[#0C1214] dark:text-white">{title}</h1>
          <p className="mt-1 text-xs text-[#5C6B73] dark:text-slate-300">{subtitle}</p>
        </div>
        {children}
      </motion.div>
      <p className="mt-6 text-center text-[11px] text-[#5C6B73] dark:text-slate-400 max-w-md">
        Simulated Frontend Authentication — Demo mode using browser localStorage.
      </p>
    </div>
  )
}

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(4, 'Password must be at least 4 characters'),
})
type LoginValues = z.infer<typeof loginSchema>

const DEMO_ROLES_QUICK: {
  role: UserRole
  label: string
  sub: string
  email: string
  icon: typeof ShieldCheck
}[] = [
  { role: 'SUPER_ADMIN', label: 'Super Admin', sub: 'Full Portfolio', email: 'admin@propmaster.demo', icon: ShieldCheck },
  { role: 'MANAGER', label: 'Manager', sub: 'Operations', email: 'manager@propmaster.demo', icon: UserCheck },
  { role: 'CUSTOMER', label: 'Tenant', sub: 'Resident', email: 'customer@propmaster.demo', icon: Users },
]

export function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuthStore()
  const { theme, toggleTheme } = useThemeStore()
  const [selectedDemoRole, setSelectedDemoRole] = React.useState<UserRole>('SUPER_ADMIN')
  const [showPassword, setShowPassword] = React.useState(false)
  const [cardFlash, setCardFlash] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: 'admin@propmaster.demo', password: DEMO_PASSWORD },
  })

  const onSubmit = async (values: LoginValues) => {
    setSubmitting(true)
    const res = await login(values.email, values.password)
    setSubmitting(false)
    if (!res.ok || !res.user) {
      toast.error(res.error || 'Login failed')
      return
    }
    toast.success(`Signed in as ${res.user.name} (${ROLE_META[res.user.role].label})`)
    navigate(ROLE_META[res.user.role].homePath)
  }

  const fillDemo = (role: UserRole, email: string) => {
    setSelectedDemoRole(role)
    setValue('email', email)
    setValue('password', DEMO_PASSWORD)
    setCardFlash(false)
    requestAnimationFrame(() => setCardFlash(true))
  }

  return (
    <div className="relative min-h-screen bg-transparent flex items-center justify-center px-4 py-8 sm:py-12 overflow-hidden">
      {/* Top-right floating Back & Theme controls */}
      <div className="fixed top-4 right-4 z-30 flex items-center gap-2">
        <Link
          to="/"
          className="rounded-full border border-white/40 dark:border-white/15 bg-white/65 dark:bg-obsidian-900/60 backdrop-blur-xl px-3.5 py-2 text-xs font-semibold text-[#0C1214] dark:text-white shadow-card hover:-translate-y-0.5 hover:border-[#0F766E]/50 transition-all"
        >
          ← Back to Home
        </Link>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/40 dark:border-white/15 bg-white/65 dark:bg-obsidian-900/60 backdrop-blur-xl text-[#0C1214] dark:text-white shadow-card hover:scale-110 hover:rotate-12 transition-all"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-[#0F766E]" />}
        </button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-[2rem] border border-white/45 dark:border-white/15 bg-white/55 dark:bg-obsidian-900/50 backdrop-blur-2xl shadow-modal overflow-hidden"
      >
        {/* Left Showcase Panel */}
        <div className="relative lg:col-span-6 p-7 sm:p-10 bg-gradient-to-br from-[#0C1214]/95 via-[#0F2426]/90 to-[#0F766E]/90 text-white flex flex-col justify-between overflow-hidden">
          <div className="absolute inset-0 bg-architectural-grid opacity-35 pointer-events-none" />
          <motion.div
            animate={{ x: [0, 18, 0], y: [0, -14, 0] }}
            transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -top-16 -right-16 h-64 w-64 rounded-full bg-teal-500/20 blur-3xl pointer-events-none"
          />
          <motion.div
            animate={{ x: [0, -14, 0], y: [0, 16, 0] }}
            transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -bottom-20 -left-16 h-64 w-64 rounded-full bg-amber-400/15 blur-3xl pointer-events-none"
          />

          <div className="relative z-10">
            <Link to="/" className="group inline-flex items-center gap-3 mb-8">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#14B8A6] to-[#0F766E] text-white shadow-lg transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <span className="text-lg font-extrabold tracking-tight block leading-none">PropMaster SaaS</span>
                <span className="text-[11px] text-teal-300/85 font-medium">Multi-Role Property OS</span>
              </div>
            </Link>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-teal-300 mb-4">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" /> Unified Command Portal
            </span>

            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
              Manage Properties, Metered Power &amp; Residents in One Glass Workspace.
            </h2>
            <p className="mt-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
              Switch effortlessly between Super Admin governance, Property Manager operations, and Tenant self-service.
            </p>
          </div>

          {/* Interactive Hoverable Feature Tiles */}
          <div className="relative z-10 mt-8 space-y-3">
            {[
              {
                icon: Zap,
                title: 'Smart Room Electricity & Load Meter',
                desc: 'Track MTR sub-meters, daily bills & configurable kWh limits.',
                tone: 'text-amber-300 bg-amber-400/15',
              },
              {
                icon: ShieldCheck,
                title: 'Live Role Feature Permissions',
                desc: 'Super Admin controls Manager & Tenant menus in real time.',
                tone: 'text-teal-300 bg-teal-400/15',
              },
              {
                icon: Layers,
                title: 'Rent, Receipts & Multi-Vertical Units',
                desc: 'PGs, Hostels, Flats & Commercial suites synced end-to-end.',
                tone: 'text-sky-300 bg-sky-400/15',
              },
            ].map((feat, idx) => {
              const Icon = feat.icon
              return (
                <motion.div
                  key={feat.title}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.12 + idx * 0.08, duration: 0.35 }}
                  whileHover={{ x: 6, scale: 1.015 }}
                  className="group flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.06] hover:bg-white/[0.12] hover:border-teal-400/40 p-3.5 backdrop-blur-md transition-colors cursor-default"
                >
                  <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6', feat.tone)}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white group-hover:text-teal-200 transition-colors">{feat.title}</p>
                    <p className="text-[11px] text-slate-300/85 mt-0.5">{feat.desc}</p>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>

        {/* Right Sign-In Form Panel */}
        <div className={cn('relative lg:col-span-6 p-7 sm:p-10 flex flex-col justify-center', cardFlash && 'nav-flash-sweep')}>
          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0C1214] dark:text-white">
              Welcome back
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#5C6B73] dark:text-slate-300">
              Pick a demo role below or enter your credentials to continue.
            </p>
          </div>

          {/* Interactive Role Quick-Select Cards */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C6B73] dark:text-slate-400">
                1-Click Demo Role Fill
              </span>
              <span className="text-[11px] font-mono text-[#0F766E] dark:text-teal-300">
                Pass: <strong>{DEMO_PASSWORD}</strong>
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {DEMO_ROLES_QUICK.map((item) => {
                const Icon = item.icon
                const active = selectedDemoRole === item.role
                return (
                  <motion.button
                    key={item.role}
                    type="button"
                    whileHover={{ y: -3, scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => fillDemo(item.role, item.email)}
                    className={cn(
                      'group relative rounded-2xl border p-2.5 text-left transition-all duration-200 overflow-hidden',
                      active
                        ? 'border-[#0F766E] bg-gradient-to-br from-[#0F766E] to-[#14B8A6] text-white shadow-card-hover'
                        : 'border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/5 text-[#0C1214] dark:text-white hover:border-[#0F766E]/50 hover:bg-white/85 dark:hover:bg-white/10'
                    )}
                  >
                    <Icon
                      className={cn(
                        'h-4 w-4 mb-1.5 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6',
                        active ? 'text-white' : 'text-[#0F766E] dark:text-teal-300'
                      )}
                    />
                    <p className="text-xs font-bold leading-tight">{item.label}</p>
                    <p className={cn('text-[10px] mt-0.5', active ? 'text-teal-100' : 'text-[#5C6B73] dark:text-slate-400')}>
                      {item.sub}
                    </p>
                  </motion.button>
                )
              })}
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <FormField label="Email Address" required error={errors.email?.message}>
              <div className="relative group">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5C6B73] group-focus-within:text-[#0F766E] transition-colors" />
                <Input
                  type="email"
                  {...register('email')}
                  placeholder="admin@propmaster.demo"
                  className="pl-10 transition-all duration-200 hover:border-[#0F766E]/50"
                />
              </div>
            </FormField>

            <FormField label="Password" required error={errors.password?.message}>
              <div className="relative group">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5C6B73] group-focus-within:text-[#0F766E] transition-colors" />
                <Input
                  type={showPassword ? 'text' : 'password'}
                  {...register('password')}
                  placeholder="••••••••"
                  className="pl-10 pr-10 transition-all duration-200 hover:border-[#0F766E]/50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5C6B73] hover:text-[#0F766E] hover:scale-110 transition-all"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </FormField>

            <div className="flex items-center justify-between text-xs pt-0.5">
              <Link
                to="/demo-roles"
                className="font-bold text-[#0F766E] dark:text-teal-300 hover:underline underline-offset-4 transition-all"
              >
                All Demo Accounts →
              </Link>
              <Link
                to="/forgot-password"
                className="font-medium text-[#5C6B73] dark:text-slate-400 hover:text-[#0C1214] dark:hover:text-white transition-colors"
              >
                Forgot password?
              </Link>
            </div>

            <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.985 }}>
              <Button type="submit" variant="accent" size="lg" className="group w-full shadow-card-hover" disabled={submitting}>
                {submitting ? 'Signing in...' : 'Sign In to Portal'}
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1.5" />
              </Button>
            </motion.div>
          </form>

          <p className="mt-6 text-center text-xs text-[#5C6B73] dark:text-slate-400">
            Don&apos;t have a demo account?{' '}
            <Link to="/register" className="font-bold text-[#0F766E] dark:text-teal-300 hover:underline underline-offset-4">
              Create one free
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  )
}

const registerSchema = z.object({
  name: z.string().min(2, 'Full name is required'),
  email: z.string().email('Valid email is required'),
  phone: z.string().min(8, 'Phone number is required'),
  role: z.enum(['CUSTOMER', 'MANAGER', 'SUPER_ADMIN']),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})
type RegisterValues = z.infer<typeof registerSchema>

export function RegisterPage() {
  const navigate = useNavigate()
  const { registerDemoAccount } = useAuthStore()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: 'CUSTOMER' },
  })

  const onSubmit = (values: RegisterValues) => {
    const res = registerDemoAccount(values)
    if (!res.ok || !res.user) {
      toast.error(res.error || 'Registration failed')
      return
    }
    toast.success('Demo account created and signed in!')
    navigate(ROLE_META[res.user.role].homePath)
  }

  return (
    <AuthCardShell title="Create Demo Account" subtitle="Register a simulated user stored in browser localStorage">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <FormField label="Full Name" required error={errors.name?.message}>
          <Input {...register('name')} placeholder="Aarav Mehta" />
        </FormField>
        <FormField label="Email Address" required error={errors.email?.message}>
          <Input type="email" {...register('email')} placeholder="aarav@example.demo" />
        </FormField>
        <FormField label="Phone Number" required error={errors.phone?.message}>
          <Input {...register('phone')} placeholder="+91 98765 43210" />
        </FormField>
        <FormField label="Demo Role" required error={errors.role?.message}>
          <Select {...register('role')}>
            <option value="CUSTOMER">Customer / Resident</option>
            <option value="MANAGER">Property Manager</option>
            <option value="SUPER_ADMIN">Super Admin</option>
          </Select>
        </FormField>
        <FormField label="Demo Password" required error={errors.password?.message}>
          <Input type="password" {...register('password')} placeholder="Minimum 6 characters" />
        </FormField>
        <Button type="submit" variant="accent" size="lg" className="w-full">
          Register &amp; Continue
        </Button>
      </form>
      <p className="mt-5 text-center text-xs text-[#5C6B73]">
        Already registered?{' '}
        <Link to="/login" className="font-bold text-[#0F766E] hover:underline">
          Sign in
        </Link>
      </p>
    </AuthCardShell>
  )
}

export function ForgotPasswordPage() {
  const [email, setEmail] = React.useState('')
  const [sent, setSent] = React.useState(false)

  return (
    <AuthCardShell title="Forgot Password" subtitle="Request a simulated password reset link">
      {sent ? (
        <div className="text-center space-y-4">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[#0F766E]" />
          <p className="text-sm text-[#0C1214] font-semibold">Reset link generated for {email}</p>
          <p className="text-xs text-[#5C6B73]">In demo mode, click below to proceed directly to the Reset Password screen.</p>
          <Link to="/reset-password" className="block">
            <Button variant="accent" className="w-full">Open Reset Password Screen</Button>
          </Link>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!email) return toast.error('Please enter your email')
            setSent(true)
            toast.success('Demo password reset link generated.')
          }}
          className="space-y-4"
        >
          <FormField label="Registered Email" required>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="manager@propmaster.demo" />
          </FormField>
          <Button type="submit" variant="accent" className="w-full">Send Reset Instructions</Button>
          <p className="text-center text-xs">
            <Link to="/login" className="font-bold text-[#0F766E] hover:underline">Back to Sign In</Link>
          </p>
        </form>
      )}
    </AuthCardShell>
  )
}

export function ResetPasswordPage() {
  const navigate = useNavigate()
  const [pw, setPw] = React.useState('')
  const [confirm, setConfirm] = React.useState('')

  return (
    <AuthCardShell title="Reset Demo Password" subtitle="Set a new password for your demo session">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (pw.length < 6) return toast.error('Password must be at least 6 characters')
          if (pw !== confirm) return toast.error('Passwords do not match')
          toast.success('Demo password updated! You can now sign in.')
          navigate('/login')
        }}
        className="space-y-4"
      >
        <FormField label="New Password" required>
          <Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="New password" />
        </FormField>
        <FormField label="Confirm Password" required>
          <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Confirm password" />
        </FormField>
        <Button type="submit" variant="accent" className="w-full">
          <KeyRound className="h-4 w-4" /> Update Password
        </Button>
      </form>
    </AuthCardShell>
  )
}

export function DemoRoleSelectionPage() {
  const navigate = useNavigate()
  const { loginAsRole } = useAuthStore()

  const roles: { role: UserRole; title: string; email: string; desc: string; icon: React.ElementType; gradient: string }[] = [
    {
      role: 'SUPER_ADMIN',
      title: 'Super Admin',
      email: 'admin@propmaster.demo',
      desc: 'Full SaaS control: approve properties, manage managers, configure subscription plans, monitor global revenue & audit logs.',
      icon: ShieldCheck,
      gradient: 'from-[#0C1214] to-[#1D2D31]',
    },
    {
      role: 'MANAGER',
      title: 'Property Manager',
      email: 'manager@propmaster.demo',
      desc: 'Assigned property operations: buildings, floors, rooms/beds, tenant onboarding, rent collection, maintenance & complaints.',
      icon: UserCheck,
      gradient: 'from-[#0F766E] to-[#14B8A6]',
    },
    {
      role: 'CUSTOMER',
      title: 'Customer / Resident',
      email: 'customer@propmaster.demo',
      desc: 'Tenant self-service: view room/bed, pay simulated rent, download receipts, submit maintenance & complaints, log visitors.',
      icon: Users,
      gradient: 'from-amber-600 to-amber-500',
    },
  ]

  const enter = (role: UserRole) => {
    const user = loginAsRole(role)
    toast.success(`Entered ${ROLE_META[role].label} as ${user.name}`)
    navigate(ROLE_META[role].homePath)
  }

  return (
    <div className="min-h-screen bg-transparent px-4 py-16">
      <div className="mx-auto max-w-5xl">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
          <Link to="/" className="inline-flex items-center gap-2 text-[#0C1214] dark:text-white font-extrabold text-sm">
            <Building2 className="h-5 w-5 text-[#0F766E] dark:text-teal-300" /> PropMaster SaaS Interactive Demo
          </Link>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0C1214] dark:text-white">Select a Demo Role to Explore</h1>
          <p className="text-sm text-[#5C6B73] dark:text-slate-300">
            All three roles share the same unified Obsidian &amp; Emerald design system and sync live via localStorage. Demo password:{' '}
            <code className="rounded-md bg-white/70 dark:bg-white/10 border border-white/40 dark:border-white/10 px-2 py-0.5 font-mono text-xs font-bold text-[#0C1214] dark:text-teal-300">{DEMO_PASSWORD}</code>
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {roles.map((r) => {
            const Icon = r.icon
            return (
              <div
                key={r.role}
                className="group rounded-3xl border border-white/40 dark:border-white/10 bg-white/65 dark:bg-obsidian-900/55 backdrop-blur-xl p-6 shadow-card hover:shadow-card-hover hover:border-[#0F766E]/40 hover:-translate-y-1.5 transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  <div className={`mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${r.gradient} text-white shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h2 className="text-lg font-extrabold text-[#0C1214] dark:text-white">{r.title}</h2>
                  <p className="mt-1 font-mono text-xs font-semibold text-[#0F766E] dark:text-teal-300">{r.email}</p>
                  <p className="mt-3 text-sm text-[#5C6B73] dark:text-slate-300 leading-relaxed">{r.desc}</p>
                </div>
                <Button onClick={() => enter(r.role)} variant="primary" className="mt-6 w-full">
                  Launch {r.title} <ArrowRight className="h-4 w-4 icon-hover-nudge" />
                </Button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export function AccessDeniedPage() {
  const { currentUser } = useAuthStore()
  return (
    <AuthCardShell title="Access Denied (403)" subtitle="Role-based access control prevented viewing this screen">
      <div className="text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-[#DC2626]">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <p className="text-sm text-[#5C6B73]">
          Your current role (<strong>{currentUser ? ROLE_META[currentUser.role].label : 'Guest'}</strong>) does not have permission to open that module.
        </p>
        <div className="flex flex-col gap-2">
          {currentUser && (
            <Link to={ROLE_META[currentUser.role].homePath}>
              <Button variant="accent" className="w-full">Return to My Dashboard</Button>
            </Link>
          )}
          <Link to="/demo-roles">
            <Button variant="outline" className="w-full">Switch Demo Role</Button>
          </Link>
        </div>
      </div>
    </AuthCardShell>
  )
}

export function SessionExpiredPage() {
  const { clearSessionExpired } = useAuthStore()
  return (
    <AuthCardShell title="Session Expired" subtitle="Your demo session timed out for security">
      <div className="text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <Clock className="h-7 w-7" />
        </div>
        <p className="text-sm text-[#5C6B73]">
          Please sign in again to continue managing your properties. Your localStorage demo data is preserved.
        </p>
        <Link to="/login" onClick={() => clearSessionExpired()}>
          <Button variant="accent" className="w-full">Sign In Again</Button>
        </Link>
      </div>
    </AuthCardShell>
  )
}
