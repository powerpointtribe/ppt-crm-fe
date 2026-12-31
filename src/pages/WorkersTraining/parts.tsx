import { useEffect, useRef, useState } from 'react'
import { SearchBox } from '@/components/ui/Listing'
import { membersService } from '@/services/members-unified'
import type { Cohort, CohortStage, CohortType, Trainee, TraineeStatus } from '@/services/workers-training'

export const day = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
export const shortDay = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

/** "3 Jan – 14 Feb 2027": the year is said once when both dates share it. */
export const span = (start: string, end: string) => {
  const sameYear = new Date(start).getFullYear() === new Date(end).getFullYear()
  return `${sameYear ? shortDay(start) : day(start)} – ${day(end)}`
}

/** YYYY-MM-DD for a date input. */
export const inputDate = (d?: string) => (d ? new Date(d).toISOString().slice(0, 10) : '')

export const errorOf = (err: any, fallback: string) => {
  const msg = err?.response?.data?.message
  return Array.isArray(msg) ? msg[0] : msg || fallback
}

export const PROGRAMMES: { key: CohortType; label: string }[] = [
  { key: 'DAVID_COMPANY', label: 'David Company' },
  { key: 'LXL_FOUNDATION', label: 'LXL Foundation' },
  { key: 'LXL_INTERMEDIATE', label: 'LXL Intermediate' },
  { key: 'LXL_ADVANCED', label: 'LXL Advanced' },
  { key: 'PASTORAL_TRAINING', label: 'Pastoral Training' },
  { key: 'MINISTRY_LEADERSHIP', label: 'Ministry Leadership' },
  { key: 'SPECIAL_TRAINING', label: 'Special Training' },
]
export const programme = (t: CohortType) => PROGRAMMES.find((p) => p.key === t)?.label || 'Training'

const tones = {
  grey: { tone: 'text-gray-500 dark:text-gray-400', dot: 'bg-gray-400' },
  teal: { tone: 'text-[#0f8f86] dark:text-teal-400', dot: 'bg-[#13A89E]' },
  blue: { tone: 'text-blue-600 dark:text-blue-400', dot: 'bg-blue-500' },
  green: { tone: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500' },
  amber: { tone: 'text-amber-600 dark:text-amber-400', dot: 'bg-amber-500' },
  red: { tone: 'text-red-600 dark:text-red-400', dot: 'bg-red-500' },
}

export const STAGES: Record<CohortStage, { label: string; tone: string; dot: string }> = {
  PLANNING: { label: 'Being planned', ...tones.grey },
  REGISTRATION_OPEN: { label: 'Sign-up open', ...tones.teal },
  REGISTRATION_CLOSED: { label: 'Sign-up closed', ...tones.amber },
  IN_PROGRESS: { label: 'Running', ...tones.blue },
  COMPLETED: { label: 'Finished', ...tones.green },
  CANCELLED: { label: 'Cancelled', ...tones.red },
  POSTPONED: { label: 'Postponed', ...tones.amber },
}

export const STATUSES: Record<TraineeStatus, { label: string; tone: string; dot: string }> = {
  REGISTERED: { label: 'Signed up', ...tones.grey },
  IN_PROGRESS: { label: 'In training', ...tones.blue },
  COMPLETED: { label: 'Completed', ...tones.green },
  DROPPED_OUT: { label: 'Dropped out', ...tones.red },
  DEFERRED: { label: 'Deferred', ...tones.amber },
  SUSPENDED: { label: 'Suspended', ...tones.amber },
}

/** A small coloured dot and label. */
export function Tag({ label, tone, dot }: { label: string; tone: string; dot: string }) {
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-medium whitespace-nowrap ${tone}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  )
}

export const places = (c: Pick<Cohort, 'maxParticipants' | 'currentParticipants'>) =>
  c.maxParticipants > 0 ? `${c.currentParticipants} of ${c.maxParticipants}` : `${c.currentParticipants}`

/** "3 of 4 classes", with whether that meets the cohort's pass mark. */
export function attendanceOf(t: Pick<Trainee, 'attended'>, marked: number, minimum: number) {
  if (!marked) return { text: 'No class marked yet', ok: null as boolean | null }
  const needed = Math.ceil((marked * minimum) / 100)
  return { text: `${t.attended} of ${marked} classes`, ok: t.attended >= needed }
}

/** The initials tile used in people rows. */
export function Initials({ name }: { name: string }) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')
  return (
    <div className="w-9 h-9 rounded-full bg-[#E7F4F2] dark:bg-teal-900/30 text-[#0f8f86] dark:text-teal-300 flex items-center justify-center text-xs font-semibold flex-shrink-0">
      {letters || '?'}
    </div>
  )
}

/** Search members of one campus by name. The parent decides what a pick does. */
export function MemberSearch({
  campusId,
  placeholder = 'Search a member by name',
  exclude = [],
  onPick,
}: {
  campusId: string
  placeholder?: string
  exclude?: string[]
  onPick: (member: any) => void
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<any[] | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>()

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current)
    const q = query.trim()
    if (!q) {
      setResults(null)
      return
    }
    timer.current = setTimeout(() => {
      membersService
        .getMembers({ search: q, limit: 6, page: 1, branchId: campusId } as any)
        .then((r) => setResults(r.items as any[]))
        .catch(() => setResults([]))
    }, 300)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [query, campusId])

  const shown = results?.filter((m) => !exclude.includes(m._id))

  return (
    <div>
      <SearchBox value={query} onChange={setQuery} placeholder={placeholder} />
      {shown && (
        <div className="mt-1 rounded-lg border border-gray-100 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700 overflow-hidden">
          {shown.length === 0 ? (
            <p className="px-3 py-2 text-xs text-gray-500 dark:text-gray-400">No match.</p>
          ) : (
            shown.map((m) => (
              <button
                key={m._id}
                type="button"
                onClick={() => {
                  onPick(m)
                  setQuery('')
                }}
                className="w-full flex items-baseline justify-between gap-3 px-3 py-2 text-left hover:bg-gray-50 dark:hover:bg-gray-700/40"
              >
                <span className="min-w-0 text-sm text-gray-900 dark:text-white truncate">
                  {m.firstName} {m.lastName}
                </span>
                <span className="text-[11px] text-gray-500 dark:text-gray-400 flex-shrink-0">{m.phone || m.email}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}
