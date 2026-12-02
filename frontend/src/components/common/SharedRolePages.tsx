import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck, KeyRound, Save } from 'lucide-react'
import { AnimatedPage } from '@/components/common/AnimatedPage'
import { PageHeader } from '@/components/common/PageHeader'
import { SectionCard } from '@/components/cards/StatCard'
import { Button } from '@/components/common/Button'
import { FormField, Input } from '@/components/common/Input'
import { useAppStore } from '@/store/useAppStore'
import { useAuthStore } from '@/store/useAuthStore'
import type { UserRole } from '@/types'
import { formatDateTime } from '@/utils/formatters'
import { cn } from '@/utils/cn'
import { toast } from 'sonner'

export function NotificationsPage({ role }: { role: UserRole }) {
  const navigate = useNavigate()
  const { currentUser } = useAuthStore()
  const { notifications, markNotificationRead, markAllNotificationsRead } = useAppStore()

  const list = notifications.filter(
    (n) =>
      (n.targetRole === role || n.targetRole === 'ALL') &&
      (!n.targetUserId || n.targetUserId === currentUser?.customerId)
  )

  return (
    <AnimatedPage>
      <PageHeader
        title="Notifications"
        description="Real-time alerts synchronized across Super Admin, Manager, and Resident portals."
        breadcrumbs={[{ label: 'Notifications' }]}
        actions={
          <Button
            variant="outline"
            onClick={() => {
              markAllNotificationsRead(role)
              toast.success('All notifications marked as read')
            }}
          >
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </Button>
        }
      />

      <SectionCard contentClassName="p-0 overflow-hidden">
        <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
          {list.map((n) => (
            <div
              key={n.id}
              onClick={() => {
                markNotificationRead(n.id)
                if (n.link) navigate(n.link)
              }}
              className={cn(
                'flex items-start justify-between gap-4 p-4 cursor-pointer hover:bg-white/45 dark:hover:bg-white/[0.06] transition-colors',
                !n.read && 'bg-teal-500/[0.08] dark:bg-teal-400/[0.09]'
              )}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-teal-500/20 bg-teal-500/15 text-[#0F766E] dark:border-teal-400/25 dark:bg-teal-400/15 dark:text-teal-300">
                  <Bell className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#0C1214] dark:text-white">{n.title}</p>
                  <p className="text-xs text-[#5C6B73] dark:text-slate-300 mt-0.5">{n.message}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{formatDateTime(n.createdAt)}</p>
                </div>
              </div>
              {!n.read && <span className="h-2.5 w-2.5 rounded-full bg-[#0F766E] dark:bg-teal-400 mt-2 shrink-0" />}
            </div>
          ))}
          {list.length === 0 && (
            <div className="p-10 text-center text-sm text-[#5C6B73] dark:text-slate-400">No notifications to display.</div>
          )}
        </div>
      </SectionCard>
    </AnimatedPage>
  )
}

export function ProfileSettingsPage() {
  const { currentUser, updateCurrentUser, changeDemoPassword } = useAuthStore()
  const [name, setName] = React.useState(currentUser?.name ?? '')
  const [phone, setPhone] = React.useState(currentUser?.phone ?? '')
  const [address, setAddress] = React.useState(currentUser?.address ?? '')
  const [prefs, setPrefs] = React.useState(
    currentUser?.notificationPreferences ?? {
      email: true,
      sms: false,
      push: true,
      rentReminders: true,
      maintenanceUpdates: true,
      announcements: true,
    }
  )
  const [currPw, setCurrPw] = React.useState('')
  const [newPw, setNewPw] = React.useState('')

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    updateCurrentUser({ name, phone, address, notificationPreferences: prefs })
    toast.success('Profile and notification preferences saved.')
  }

  const handlePassword = (e: React.FormEvent) => {
    e.preventDefault()
    if (newPw.length < 6) return toast.error('New password must be at least 6 characters.')
    const res = changeDemoPassword(currPw, newPw)
    if (!res.ok) return toast.error(res.error || 'Failed to update password')
    toast.success('Demo password updated in localStorage.')
    setCurrPw('')
    setNewPw('')
  }

  return (
    <AnimatedPage>
      <PageHeader
        title="Profile Settings"
        description="Manage personal information, notification channels, and demo account password."
        breadcrumbs={[{ label: 'Profile Settings' }]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 max-w-5xl">
        <form onSubmit={saveProfile} className="lg:col-span-7 space-y-6">
          <SectionCard title="Personal Information">
            <div className="space-y-4">
              <FormField label="Full Name"><Input value={name} onChange={(e) => setName(e.target.value)} /></FormField>
              <FormField label="Email Address"><Input value={currentUser?.email ?? ''} disabled /></FormField>
              <FormField label="Phone Number"><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></FormField>
              <FormField label="Address"><Input value={address} onChange={(e) => setAddress(e.target.value)} /></FormField>
            </div>
          </SectionCard>

          <SectionCard title="Notification Preferences">
            <div className="space-y-2.5 text-sm">
              {[
                { key: 'email', label: 'Email Notifications' },
                { key: 'sms', label: 'SMS Alerts' },
                { key: 'push', label: 'Browser Push Notifications' },
                { key: 'rentReminders', label: 'Rent & Billing Reminders' },
                { key: 'maintenanceUpdates', label: 'Maintenance Status Updates' },
                { key: 'announcements', label: 'Property Announcements' },
              ].map((item) => (
                <label key={item.key} className="glass-surface flex items-center justify-between rounded-xl p-3 cursor-pointer hover:border-[#0F766E]/40 transition-colors">
                  <span className="text-[#11181C] dark:text-slate-100">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={prefs[item.key as keyof typeof prefs]}
                    onChange={(e) => setPrefs({ ...prefs, [item.key]: e.target.checked })}
                    className="h-4 w-4 accent-[#0F766E]"
                  />
                </label>
              ))}
            </div>
          </SectionCard>

          <Button type="submit" variant="primary">
            <Save className="h-4 w-4" /> Save Profile Changes
          </Button>
        </form>

        <form onSubmit={handlePassword} className="lg:col-span-5 space-y-6">
          <SectionCard title="Change Demo Password" description="Updates simulated login credentials in localStorage.">
            <div className="space-y-4">
              <FormField label="Current Demo Password" required>
                <Input type="password" value={currPw} onChange={(e) => setCurrPw(e.target.value)} placeholder="Demo@123" />
              </FormField>
              <FormField label="New Demo Password" required>
                <Input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="Minimum 6 characters" />
              </FormField>
              <Button type="submit" variant="outline" className="w-full">
                <KeyRound className="h-4 w-4" /> Update Demo Password
              </Button>
            </div>
          </SectionCard>
        </form>
      </div>
    </AnimatedPage>
  )
}
