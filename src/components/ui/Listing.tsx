import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react'

/**
 * Building blocks for compact, paged lists: search box, segmented filter,
 * paging state and the footer that goes with it. Lists show 10 per page by
 * default.
 */

/** Default number of rows per page. */
export const PAGE_SIZE = 10

export function SearchBox({
  value,
  onChange,
  placeholder = 'Search by name or email',
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
}) {
  return (
    <div className="relative flex-1 min-w-0">
      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full h-9 pl-8 pr-8 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm placeholder:text-gray-400 focus:ring-2 focus:ring-[#13A89E]/30 focus:border-[#13A89E] outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  )
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { key: T; label: string; count?: number }[]
  value: T
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="inline-flex gap-0.5 p-0.5 bg-gray-100 dark:bg-gray-800 rounded-lg overflow-x-auto max-w-full"
    >
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          role="tab"
          aria-selected={value === o.key}
          onClick={() => onChange(o.key)}
          className={`h-8 px-2.5 text-xs font-medium rounded-md transition whitespace-nowrap ${
            value === o.key
              ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
              : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
          }`}
        >
          {o.label}
          {o.count != null && <span className="ml-1 tabular-nums opacity-60">{o.count}</span>}
        </button>
      ))}
    </div>
  )
}

export const PAGE_SIZES = [10, 20, 50]

/** Pages a list, 10 per page by default. Goes back to page 1 whenever `resetKey` changes. */
export function usePaging(total: number, resetKey: string) {
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(PAGE_SIZE)
  useEffect(() => {
    setPage(1)
  }, [resetKey, size])
  const pages = Math.max(1, Math.ceil(total / size))
  const current = Math.min(page, pages)
  return { page: current, pages, size, setPage, setSize, start: (current - 1) * size, end: Math.min(total, current * size) }
}

export type Paging = ReturnType<typeof usePaging>

export function ListFooter({
  total,
  paging,
  noun = 'Rows',
}: {
  total: number
  paging: Paging
  /** What is being listed, for the per-page control's label, e.g. "Members". */
  noun?: string
}) {
  if (total === 0) return null
  const { page, pages, size, setPage, setSize, start, end } = paging
  const step =
    'h-8 w-8 inline-flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:border-[#13A89E]/40 hover:text-[#13A89E] disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:text-gray-600 transition'
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-1 text-xs text-gray-500 dark:text-gray-400">
      <span className="tabular-nums">
        Showing {start + 1}–{end} of {total}
      </span>
      <div className="flex items-center gap-2">
        {total > PAGE_SIZES[0] && (
          <select
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
            aria-label={`${noun} per page`}
            className="h-8 pl-2 pr-6 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-xs text-gray-600 dark:text-gray-300 outline-none focus:border-[#13A89E]"
          >
            {PAGE_SIZES.map((n) => (
              <option key={n} value={n}>
                {n} per page
              </option>
            ))}
          </select>
        )}
        {pages > 1 && (
          <>
            <button type="button" onClick={() => setPage(page - 1)} disabled={page <= 1} aria-label="Previous page" className={step}>
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="tabular-nums whitespace-nowrap">
              Page {page} of {pages}
            </span>
            <button type="button" onClick={() => setPage(page + 1)} disabled={page >= pages} aria-label="Next page" className={step}>
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </div>
  )
}
