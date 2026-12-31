import { type ReactNode } from 'react'
import { Star } from 'lucide-react'
import type { GroupMemberWithRating } from '@/services/workforce-rating'

export { PAGE_SIZE, PAGE_SIZES, SearchBox, Segmented, usePaging, ListFooter } from '@/components/ui/Listing'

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
