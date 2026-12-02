import * as React from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Building2, Menu, X, ArrowRight } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { useAuthStore } from '@/store/useAuthStore'
import { ROLE_META } from '@/components/layout/navConfig'
import { cn } from '@/utils/cn'

const PUBLIC_LINKS = [
  { label: 'Features', to: '/features' },
  { label: 'Property Types', to: '/property-types' },
  { label: 'Pricing', to: '/pricing' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
]

export function PublicLayout() {
  const location = useLocation()
  const [mobileMenu, setMobileMenu] = React.useState(false)
  const [flashingLink, setFlashingLink] = React.useState<string | null>(null)
  const [contentSweepId, setContentSweepId] = React.useState(0)
  const flashTimerRef = React.useRef<number | null>(null)
  const { isAuthenticated, currentUser } = useAuthStore()

  React.useEffect(() => {
    return () => {
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current)
    }
  }, [])

  const handlePublicNavClick = React.useCallback((to: string) => {
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current)
    setFlashingLink(to)
    setContentSweepId((id) => id + 1)

    const hashIdx = to.indexOf('#')
    if (hashIdx !== -1) {
      const targetId = to.slice(hashIdx + 1)
      const el = document.getElementById(targetId)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    flashTimerRef.current = window.setTimeout(() => {
      setFlashingLink(null)
    }, 580)
  }, [])

  React.useEffect(() => {
    if (location.hash) {
      const el = document.getElementById(location.hash.slice(1))
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }
  }, [location.hash])

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-[#11181C] dark:text-slate-100">
      <header className="sticky top-0 z-40 glass-surface border-x-0 border-t-0">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            onClick={() => handlePublicNavClick('/')}
            className="group flex items-center gap-2.5"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0C1214] to-[#0F766E] text-white shadow-sm ring-1 ring-white/25 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-extrabold tracking-tight text-[#0C1214] dark:text-white">PropMaster</span>
              <span className="ml-1.5 rounded-md bg-[#F0FDFA]/80 dark:bg-teal-950/60 border border-[#CCFBF1] dark:border-teal-800/60 px-1.5 py-0.5 text-[10px] font-bold text-[#0F766E] dark:text-teal-300 backdrop-blur-sm">
                SAAS
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-2">
            {PUBLIC_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={() => handlePublicNavClick(link.to)}
                className={({ isActive }) =>
                  cn(
                    'relative rounded-xl px-3.5 py-1.5 text-sm font-semibold transition-all duration-200 active:scale-[0.97]',
                    flashingLink === link.to && 'nav-flash-sweep',
                    isActive
                      ? 'bg-[#0F766E]/15 dark:bg-teal-400/15 text-[#0F766E] dark:text-teal-300 border border-[#0F766E]/20 dark:border-teal-400/25 shadow-sm backdrop-blur-md'
                      : 'text-[#5C6B73] dark:text-slate-300 hover:text-[#0C1214] dark:hover:text-white hover:bg-white/50 dark:hover:bg-white/[0.06] border border-transparent'
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            {isAuthenticated && currentUser ? (
              <Link
                to={ROLE_META[currentUser.role].homePath}
                onClick={() => handlePublicNavClick(ROLE_META[currentUser.role].homePath)}
              >
                <Button variant="accent">
                  Open {ROLE_META[currentUser.role].label} <ArrowRight className="h-4 w-4 icon-hover-nudge" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/demo-roles" onClick={() => handlePublicNavClick('/demo-roles')}>
                  <Button variant="subtle">Live Demo</Button>
                </Link>
                <Link to="/login" onClick={() => handlePublicNavClick('/login')}>
                  <Button variant="outline">Sign In</Button>
                </Link>
                <Link to="/register" onClick={() => handlePublicNavClick('/register')}>
                  <Button variant="primary">Start Free Trial</Button>
                </Link>
              </>
            )}
          </div>

          <button
            onClick={() => setMobileMenu((o) => !o)}
            className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl glass-input text-[#0C1214] dark:text-white"
            aria-label="Toggle menu"
          >
            {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenu && (
          <div className="md:hidden border-t border-white/40 dark:border-white/10 glass-modal px-4 py-4 space-y-2">
            {PUBLIC_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={() => {
                  handlePublicNavClick(link.to)
                  setMobileMenu(false)
                }}
                className={({ isActive }) =>
                  cn(
                    'block rounded-xl px-3 py-2 text-sm font-semibold transition-all',
                    flashingLink === link.to && 'nav-flash-sweep',
                    isActive
                      ? 'bg-[#0F766E]/15 dark:bg-teal-400/15 text-[#0F766E] dark:text-teal-300'
                      : 'text-[#11181C] dark:text-slate-200 hover:bg-white/50 dark:hover:bg-white/10'
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
            <div className="pt-2 flex flex-col gap-2 border-t border-white/40 dark:border-white/10">
              <Link
                to="/demo-roles"
                onClick={() => {
                  handlePublicNavClick('/demo-roles')
                  setMobileMenu(false)
                }}
              >
                <Button variant="subtle" className="w-full">Launch Live Demo</Button>
              </Link>
              <Link
                to="/login"
                onClick={() => {
                  handlePublicNavClick('/login')
                  setMobileMenu(false)
                }}
              >
                <Button variant="outline" className="w-full">Sign In</Button>
              </Link>
              <Link
                to="/register"
                onClick={() => {
                  handlePublicNavClick('/register')
                  setMobileMenu(false)
                }}
              >
                <Button variant="primary" className="w-full">Start Free Trial</Button>
              </Link>
            </div>
          </div>
        )}
      </header>

      <main
        key={contentSweepId}
        className={cn('flex-1', contentSweepId > 0 && 'page-flash-sweep')}
      >
        <Outlet />
      </main>

      <footer className="border-t border-white/15 bg-[#0C1214]/85 dark:bg-[#060A0C]/80 backdrop-blur-2xl text-slate-300 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12)]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5 text-white">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#14B8A6] to-[#0F766E] ring-1 ring-white/20">
                  <Building2 className="h-4 w-4" />
                </div>
                <span className="text-base font-extrabold">PropMaster SaaS</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-400">
                Centralized enterprise property management platform for PGs, Hostels, Apartments, Gated Communities, Co-living, Commercial Buildings, and Office Spaces.
              </p>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-teal-300 mb-3">Platform</h4>
              <ul className="space-y-2 text-xs">
                <li><Link to="/features" onClick={() => handlePublicNavClick('/features')} className="hover:text-white transition-colors">Core Features</Link></li>
                <li><Link to="/property-types" onClick={() => handlePublicNavClick('/property-types')} className="hover:text-white transition-colors">Supported Property Types</Link></li>
                <li><Link to="/pricing" onClick={() => handlePublicNavClick('/pricing')} className="hover:text-white transition-colors">Pricing Plans</Link></li>
                <li><Link to="/demo-roles" onClick={() => handlePublicNavClick('/demo-roles')} className="hover:text-white transition-colors">Interactive Role Demo</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-teal-300 mb-3">Company</h4>
              <ul className="space-y-2 text-xs">
                <li><Link to="/about" onClick={() => handlePublicNavClick('/about')} className="hover:text-white transition-colors">About Us</Link></li>
                <li><Link to="/contact" onClick={() => handlePublicNavClick('/contact')} className="hover:text-white transition-colors">Contact Sales</Link></li>
                <li><Link to="/login" onClick={() => handlePublicNavClick('/login')} className="hover:text-white transition-colors">Sign In</Link></li>
                <li><Link to="/register" onClick={() => handlePublicNavClick('/register')} className="hover:text-white transition-colors">Create Account</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-teal-300 mb-3">Demo Environment</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Frontend prototype with realistic mock data &amp; browser localStorage persistence. Architected for seamless .NET 8 Web API &amp; SQL Server integration.
              </p>
            </div>
          </div>
          <div className="mt-10 border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
            <p>© {new Date().getFullYear()} PropMaster Technologies. All rights reserved.</p>
            <p>Simulated Frontend Demo — No real database or payment gateway connected.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
