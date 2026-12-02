import { Zap, AlertTriangle } from 'lucide-react'
import { cn } from '@/utils/cn'
import { formatCurrency } from '@/utils/formatters'

export const ELECTRICITY_LOAD_LIMIT = 300

export function getDailyBillMetrics(unitsConsumed: number, totalAmount: number, daysInCycle = 30) {
  const safeDays = Math.max(1, daysInCycle)
  const dailyUnits = Number((unitsConsumed / safeDays).toFixed(1))
  const dailyBill = Math.round(totalAmount / safeDays)
  return { dailyUnits, dailyBill }
}

export function generateDailyUsageRows(
  unitsConsumed: number,
  ratePerUnit: number,
  fixedCharge: number,
  days = 7,
  limit = ELECTRICITY_LOAD_LIMIT
) {
  const avgDailyUnits = unitsConsumed / 30
  const dailyFixed = fixedCharge / 30
  const weights = [0.85, 1.05, 0.95, 1.15, 0.9, 1.1, 1.0]
  const today = new Date()

  let runningLoad = Math.max(0, Math.round(unitsConsumed - avgDailyUnits * days))
  return Array.from({ length: days }, (_, idx) => {
    const d = new Date(today)
    d.setDate(today.getDate() - (days - 1 - idx))
    const units = Number((avgDailyUnits * weights[idx % weights.length]).toFixed(1))
    runningLoad = Number((runningLoad + units).toFixed(1))
    const amount = Math.round(units * ratePerUnit + dailyFixed)
    return {
      date: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      units,
      amount,
      cumulativeLoad: runningLoad,
      isOverLimit: runningLoad > limit,
    }
  }).reverse()
}

export function ElectricityLoadBar({
  unitsConsumed,
  limit = ELECTRICITY_LOAD_LIMIT,
  compact = false,
  className,
}: {
  unitsConsumed: number
  limit?: number
  compact?: boolean
  className?: string
}) {
  const pct = Math.min(100, Math.round((unitsConsumed / limit) * 100))
  const isOver = unitsConsumed > limit
  const isNear = !isOver && unitsConsumed >= limit * 0.8

  const barColor = isOver
    ? 'from-rose-500 via-red-500 to-orange-500'
    : isNear
      ? 'from-amber-400 to-orange-500'
      : 'from-[#0F766E] to-[#14B8A6]'

  return (
    <div className={cn('w-full', className)}>
      <div className={cn('flex items-center justify-between gap-2', compact ? 'text-[11px] mb-1' : 'text-xs mb-1.5')}>
        <span className="inline-flex items-center gap-1 font-semibold text-[#11181C] dark:text-slate-200">
          {isOver ? (
            <AlertTriangle className="h-3.5 w-3.5 text-rose-500 shrink-0" />
          ) : (
            <Zap className={cn('h-3.5 w-3.5 shrink-0', isNear ? 'text-amber-500' : 'text-[#0F766E] dark:text-teal-400')} />
          )}
          <span>
            {unitsConsumed} / {limit} kWh
          </span>
        </span>
        <span
          className={cn(
            'font-bold',
            isOver
              ? 'text-rose-600 dark:text-rose-400'
              : isNear
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-[#0F766E] dark:text-teal-300'
          )}
        >
          {isOver ? `High Load (+${unitsConsumed - limit} kWh)` : `${pct}% Load`}
        </span>
      </div>

      <div className={cn('w-full overflow-hidden rounded-full bg-slate-200/75 dark:bg-white/10', compact ? 'h-2' : 'h-3')}>
        <div
          className={cn('h-full rounded-full bg-gradient-to-r transition-all duration-500', barColor)}
          style={{ width: `${pct}%` }}
        />
      </div>

      {!compact && (
        <p className="mt-1.5 text-[11px] text-[#5C6B73] dark:text-slate-400">
          {isOver
            ? `Exceeded ${limit} kWh room load threshold — high-usage slab active.`
            : `${limit - unitsConsumed} kWh remaining before the ${limit} kWh high-load threshold.`}
        </p>
      )}
    </div>
  )
}

export function DailyBillPill({ unitsConsumed, totalAmount }: { unitsConsumed: number; totalAmount: number }) {
  const { dailyUnits, dailyBill } = getDailyBillMetrics(unitsConsumed, totalAmount)
  return (
    <div className="text-xs">
      <p className="font-bold text-[#11181C] dark:text-white">{formatCurrency(dailyBill)}/day</p>
      <p className="text-[11px] text-[#5C6B73] dark:text-slate-400">{dailyUnits} kWh/day</p>
    </div>
  )
}
