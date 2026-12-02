import * as React from 'react'
import { Search, ChevronLeft, ChevronRight, ArrowUpDown, Inbox } from 'lucide-react'
import { cn } from '@/utils/cn'

export interface Column<T> {
  key: string
  header: string
  sortable?: boolean
  sortValue?: (row: T) => string | number
  render: (row: T) => React.ReactNode
  className?: string
}

interface DataTableProps<T> {
  data: T[]
  columns: Column<T>[]
  keyExtractor: (row: T) => string
  searchPlaceholder?: string
  searchFilter?: (row: T, query: string) => boolean
  toolbarExtra?: React.ReactNode
  pageSize?: number
  emptyTitle?: string
  emptyDescription?: string
  onRowClick?: (row: T) => void
}

export function DataTable<T>({
  data,
  columns,
  keyExtractor,
  searchPlaceholder = 'Search records...',
  searchFilter,
  toolbarExtra,
  pageSize = 8,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search query or filters.',
  onRowClick,
}: DataTableProps<T>) {
  const [query, setQuery] = React.useState('')
  const [page, setPage] = React.useState(1)
  const [sortKey, setSortKey] = React.useState<string | null>(null)
  const [sortDir, setSortDir] = React.useState<'asc' | 'desc'>('asc')

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q || !searchFilter) return data
    return data.filter((row) => searchFilter(row, q))
  }, [data, query, searchFilter])

  const sorted = React.useMemo(() => {
    if (!sortKey) return filtered
    const col = columns.find((c) => c.key === sortKey)
    if (!col?.sortValue) return filtered
    return [...filtered].sort((a, b) => {
      const av = col.sortValue!(a)
      const bv = col.sortValue!(b)
      const cmp =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv))
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [filtered, sortKey, sortDir, columns])

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paged = sorted.slice((safePage - 1) * pageSize, safePage * pageSize)

  React.useEffect(() => {
    setPage(1)
  }, [query, data.length])

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  return (
    <div className="glass-card rounded-2xl overflow-hidden">
      {(searchFilter || toolbarExtra) && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-black/[0.06] dark:border-white/[0.08] bg-white/25 dark:bg-white/[0.02] p-4">
          {searchFilter ? (
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C6B73] dark:text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="glass-input w-full rounded-xl pl-10 pr-3 py-2 text-sm text-[#11181C] dark:text-slate-100 placeholder:text-[#5C6B73] dark:placeholder:text-slate-400"
              />
            </div>
          ) : (
            <div />
          )}
          {toolbarExtra && <div className="flex flex-wrap items-center gap-2">{toolbarExtra}</div>}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-black/[0.06] dark:border-white/[0.08] bg-white/35 dark:bg-white/[0.03] backdrop-blur-md">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    'px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider text-[#5C6B73] dark:text-slate-300 whitespace-nowrap',
                    col.sortable && 'cursor-pointer select-none hover:text-[#0F766E] dark:hover:text-teal-300',
                    col.className
                  )}
                  onClick={() => col.sortable && handleSort(col.key)}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {col.header}
                    {col.sortable && <ArrowUpDown className="h-3 w-3 opacity-60" />}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-sm">
            {paged.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-6 py-12 text-center">
                  <div className="mx-auto flex max-w-xs flex-col items-center">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.06] text-[#5C6B73] dark:text-slate-400 backdrop-blur-md">
                      <Inbox className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-bold text-[#11181C] dark:text-white">{emptyTitle}</p>
                    <p className="mt-1 text-xs text-[#5C6B73] dark:text-slate-400">{emptyDescription}</p>
                  </div>
                </td>
              </tr>
            ) : (
              paged.map((row) => (
                <tr
                  key={keyExtractor(row)}
                  onClick={() => onRowClick?.(row)}
                  className={cn(
                    'transition-colors hover:bg-teal-500/[0.07] dark:hover:bg-teal-400/[0.08]',
                    onRowClick && 'cursor-pointer'
                  )}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn('px-4 py-3.5 text-[#11181C] dark:text-slate-200 align-middle', col.className)}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {sorted.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] dark:border-white/[0.08] bg-white/20 dark:bg-white/[0.02] px-4 py-3 text-xs text-[#5C6B73] dark:text-slate-400">
          <span>
            Showing <strong className="text-[#0C1214] dark:text-white">{(safePage - 1) * pageSize + 1}</strong> to{' '}
            <strong className="text-[#0C1214] dark:text-white">{Math.min(safePage * pageSize, sorted.length)}</strong> of{' '}
            <strong className="text-[#0C1214] dark:text-white">{sorted.length}</strong> entries
          </span>
          <div className="flex items-center gap-1.5">
            <button
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="glass-surface inline-flex h-8 w-8 items-center justify-center rounded-xl hover:border-[#0F766E]/50 hover:text-[#0F766E] dark:hover:text-teal-300 disabled:opacity-40 transition-all"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2.5 font-bold text-[#0C1214] dark:text-white">
              {safePage} / {totalPages}
            </span>
            <button
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="glass-surface inline-flex h-8 w-8 items-center justify-center rounded-xl hover:border-[#0F766E]/50 hover:text-[#0F766E] dark:hover:text-teal-300 disabled:opacity-40 transition-all"
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
