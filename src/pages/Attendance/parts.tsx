import { SERVICE_TYPE_LABELS } from '@/services/service-attendance'

/** Pieces specific to the Attendance module. The generic ones live in ui/Kit. */
export {
  card,
  primaryButton,
  quietButton,
  iconButton,
  field,
  StatCards,
  Chip,
  EmptyState,
  ListSkeleton,
} from '@/components/ui/Kit'
/** "sunday_first_service" → "Sunday 1st Service"; unknown types are tidied up. */
export function serviceLabel(type?: string | null) {
  if (!type) return 'Service'
  return (
    SERVICE_TYPE_LABELS[type] ||
    type.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  )
}

/** Month over day, in the same tile shape as the member avatars. */
export function DateTile({ date, muted = false }: { date: string; muted?: boolean }) {
  const d = new Date(date)
  return (
    <div
      className={`w-11 h-11 rounded-xl flex flex-col items-center justify-center flex-shrink-0 ${
        muted ? 'bg-gray-100 dark:bg-gray-700/60' : 'bg-[#E7F4F2] dark:bg-[#13A89E]/10'
      }`}
    >
      <span
        className={`text-[10px] font-semibold uppercase leading-none ${
          muted ? 'text-gray-500 dark:text-gray-400' : 'text-[#13A89E]'
        }`}
      >
        {d.toLocaleDateString('en-GB', { month: 'short' })}
      </span>
      <span
        className={`text-sm font-bold leading-tight tabular-nums ${
          muted ? 'text-gray-700 dark:text-gray-200' : 'text-[#0f7f78] dark:text-[#5fd0c7]'
        }`}
      >
        {d.getDate()}
      </span>
    </div>
  )
}

/** A letter tile for a district or unit. */
export function GroupTile({ type }: { type: string }) {
  const district = type === 'district'
  return (
    <div className="w-11 h-11 rounded-xl bg-[#E7F4F2] dark:bg-[#13A89E]/10 flex items-center justify-center flex-shrink-0 text-sm font-bold text-[#13A89E]">
      {district ? 'D' : 'U'}
    </div>
  )
}

export function rateTone(rate: number) {
  if (rate >= 75) return { text: 'text-emerald-600 dark:text-emerald-400', bar: 'bg-emerald-500' }
  if (rate >= 50) return { text: 'text-amber-600 dark:text-amber-400', bar: 'bg-amber-500' }
  return { text: 'text-red-600 dark:text-red-400', bar: 'bg-red-500' }
}

/** "7 of 9" with a small bar and the percentage. Shows nothing countable as a dash. */
export function Turnout({ present, total }: { present: number; total: number }) {
  if (!total) return <span className="text-xs text-gray-400">No one marked</span>
  const rate = Math.round((present / total) * 100)
  const tone = rateTone(rate)
  return (
    <div className="flex items-center gap-2 flex-shrink-0">
      <span className="text-xs text-gray-500 dark:text-gray-400 tabular-nums whitespace-nowrap">
        <span className="font-semibold text-gray-900 dark:text-white">{present}</span> of {total}
      </span>
      <div className="hidden sm:block w-14 h-1.5 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
        <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${rate}%` }} />
      </div>
      <span className={`text-xs font-semibold tabular-nums w-9 text-right ${tone.text}`}>{rate}%</span>
    </div>
  )
}

export const shortDate = (d: string) =>
  new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

export const longDate = (d: string) =>
  new Date(d).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

/** ISO week number + year → the Monday that week starts on. */
export function isoWeekStart(year: number, week: number) {
  const jan4 = new Date(Date.UTC(year, 0, 4))
  const day = jan4.getUTCDay() || 7
  const monday = new Date(jan4)
  monday.setUTCDate(jan4.getUTCDate() - day + 1 + (week - 1) * 7)
  return monday
}
