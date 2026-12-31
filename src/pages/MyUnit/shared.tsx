import { useEffect, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Search, Star, X } from 'lucide-react'
import type { GroupMemberWithRating } from '@/services/workforce-rating'

/** Default number of members per page. */
export const PAGE_SIZE = 10

export const fullName = (m: GroupMemberWithRating) => `${m.firstName} ${m.lastName}`.trim()

export function matchesSearch(m: GroupMemberWithRating, query: string) {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return (
    fullName(m).toLowerCase().includes(q) ||
    (!!m.email && m.email.toLowerCase().includes(q))
  )
}

export function MemberAvatar({ member }: { member: GroupMemberWithRating }) {
  if (member.profilePicture) {
    return (
      <img
        src={member.profilePicture}
        alt=""
        loading="lazy"
        className="w-11 h-11 rounded-xl object-cover flex-shrink-0"
      />
    )
  }
  return (
    <div className="w-11 h-11 rounded-xl bg-[#E7F4F2] dark:bg-[#13A89E]/10 flex items-center justify-center flex-shrink-0">
      <span className="text-sm font-semibold text-[#13A89E]">
        {(member.firstName[0] || '').toUpperCase()}
        {(member.lastName[0] || '').toUpperCase()}
      </span>
    </div>
  )
}

/** A member as a card, in the same style as the Apps cards. `trailing` sits on the right. */
export function MemberCard({
  member,
  onClick,
  trailing,
}: {
  member: GroupMemberWithRating
  onClick: () => void
  trailing?: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-3 p-3.5 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 hover:border-[#13A89E]/30 hover:shadow-sm transition-all text-left group min-w-0"
    >
      <MemberAvatar member={member} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-gray-900 dark:text-white group-hover:text-[#13A89E] transition-colors truncate">
          {fullName(member)}
        </p>
        <div className="flex items-center gap-2 mt-0.5 min-w-0">
          <StatusLabel active={member.isActive} />
          <AttendanceMeter member={member} />
        </div>
      </div>
      {trailing}
    </button>
  )
}

export function RatingChip({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-1 bg-amber-50 dark:bg-amber-900/30 rounded-lg flex-shrink-0">
      <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
      <span className="text-xs font-semibold text-amber-700 dark:text-amber-300 tabular-nums">{value}</span>
    </span>
  )
}

/** Attendance over the recent service weeks, as a small bar with the numbers spelt out. */
export function AttendanceMeter({ member }: { member: GroupMemberWithRating }) {
  const { weeksPresent, weeksExpected, isActive } = member
  if (!weeksExpected) {
    return null
  }
  const pct = Math.min(100, Math.round((weeksPresent / weeksExpected) * 100))
  return (
    <span
      className="inline-flex items-center gap-1.5"
      title={`Attended ${weeksPresent} of the last ${weeksExpected} service weeks`}
    >
      <span className="w-10 h-1 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
        <span
          className={`block h-full rounded-full ${isActive ? 'bg-emerald-500' : 'bg-red-400'}`}
          style={{ width: `${pct}%` }}
        />
      </span>
      <span className="text-[11px] text-gray-500 dark:text-gray-400 tabular-nums truncate">
        {weeksPresent} of {weeksExpected} weeks
      </span>
    </span>
  )
}

export function StatusLabel({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 text-[11px] font-medium ${
        active ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-red-500'}`} />
      {active ? 'Active' : 'Inactive'}
    </span>
  )
}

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

export function ListFooter({
  total,
  paging,
}: {
  total: number
  paging: ReturnType<typeof usePaging>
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
            aria-label="Members per page"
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
