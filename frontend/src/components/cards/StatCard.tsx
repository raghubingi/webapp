import * as React from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/utils/cn'

interface StatCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: React.ReactNode
  trend?: { value: string; positive?: boolean }
  accent?: 'navy' | 'blue' | 'green' | 'amber' | 'red' | 'sky'
  className?: string
  onClick?: () => void
}

const ACCENT_MAP = {
  navy: {
    well: 'bg-gradient-to-br from-[#0C1214] to-[#1D2D31] text-[#14B8A6] shadow-sm',
    bar: 'from-[#0C1214] to-[#0F766E]',
  },
  blue: {
    well: 'bg-gradient-to-br from-[#0F766E] to-[#14B8A6] text-white shadow-sm',
    bar: 'from-[#0F766E] to-[#14B8A6]',
  },
  green: {
    well: 'bg-gradient-to-br from-emerald-600 to-emerald-500 text-white shadow-sm',
    bar: 'from-emerald-600 to-teal-500',
  },
  amber: {
    well: 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm',
    bar: 'from-amber-500 to-orange-500',
  },
  red: {
    well: 'bg-gradient-to-br from-rose-600 to-red-500 text-white shadow-sm',
    bar: 'from-rose-600 to-red-500',
  },
  sky: {
    well: 'bg-gradient-to-br from-teal-700 to-cyan-600 text-white shadow-sm',
    bar: 'from-teal-600 to-cyan-500',
  },
}

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  trend,
  accent = 'blue',
  className,
  onClick,
}: StatCardProps) {
  const palette = ACCENT_MAP[accent]
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      whileHover={{ y: -4 }}
      onClick={onClick}
      className={cn(
        'group glass-card glass-card-hover relative overflow-hidden rounded-2xl p-5',
        onClick && 'cursor-pointer',
        className
      )}
    >
      {/* Subtle top-left specular hover shimmer */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/35 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 dark:from-white/[0.08]" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C6B73] dark:text-slate-300 truncate">
            {title}
          </p>
          <p className="text-2xl font-extrabold tracking-tight text-[#0C1214] dark:text-white truncate">
            {value}
          </p>
        </div>
        <div
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 ease-out group-hover:scale-110 group-hover:-rotate-6',
            palette.well
          )}
        >
          {icon}
        </div>
      </div>

      {(subtitle || trend) && (
        <div className="relative mt-3.5 flex items-center justify-between gap-2 text-xs">
          {trend && (
            <span
              className={cn(
                'inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-bold backdrop-blur-sm',
                trend.positive
                  ? 'bg-emerald-500/15 border-emerald-500/25 text-emerald-700 dark:bg-emerald-400/15 dark:border-emerald-400/25 dark:text-emerald-300'
                  : 'bg-rose-500/15 border-rose-500/25 text-rose-700 dark:bg-rose-400/15 dark:border-rose-400/25 dark:text-rose-300'
              )}
            >
              {trend.value}
            </span>
          )}
          {subtitle && <span className="text-[#5C6B73] dark:text-slate-300 truncate font-medium">{subtitle}</span>}
        </div>
      )}

      {/* Animated bottom emerald accent reveal on hover */}
      <div
        className={cn(
          'absolute inset-x-0 bottom-0 h-[3px] origin-left scale-x-0 bg-gradient-to-r transition-transform duration-300 group-hover:scale-x-100',
          palette.bar
        )}
      />
    </motion.div>
  )
}

export function SectionCard({
  title,
  description,
  action,
  children,
  className,
  contentClassName,
}: {
  title?: string
  description?: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
  contentClassName?: string
}) {
  return (
    <div
      className={cn(
        'glass-card rounded-2xl hover:shadow-glass-hover transition-all duration-200',
        className
      )}
    >
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.08] px-5 py-4">
          <div>
            {title && <h2 className="text-[15px] font-bold text-[#0C1214] dark:text-white">{title}</h2>}
            {description && <p className="text-xs text-[#5C6B73] dark:text-slate-300 mt-0.5">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={cn('p-5', contentClassName)}>{children}</div>
    </div>
  )
}
