import { useState, useEffect, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Loader2,
  Star,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  RefreshCw,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react'
import { AnimatePresence } from 'framer-motion'
import {
  workforceRatingService,
  GroupMemberWithRating,
  WorkforceRatingItem,
} from '@/services/workforce-rating'
import { showToast } from '@/utils/toast'
import {
  ListFooter,
  MemberCard,
  RatingChip,
  SearchBox,
  Segmented,
  fullName,
  matchesSearch,
  usePaging,
} from './shared'
import { Draft, MONTHS, RatingSheet, overallOf, sameDraft, toDraft } from './RatingSheet'

interface Props {
  groupId: string
  /** Reports the member count once loaded, for the page subtitle. */
  onCount?: (count: number) => void
}

type Filter = 'all' | 'active' | 'inactive' | 'todo' | 'done'
type SortKey = 'name' | 'attendance' | 'rating'

/**
 * The group on one page. By default a member card opens their profile.
 * Turning on "Rate members" switches the same cards to rating: each card opens
 * the rating panel, and "Rate all" walks through everyone still to rate.
 */
export default function UnitHome({ groupId, onCount }: Props) {
  const navigate = useNavigate()
  const now = new Date()
  const thisMonth = now.getMonth() + 1
  const thisYear = now.getFullYear()
  const [month, setMonth] = useState(thisMonth)
  const [year, setYear] = useState(thisYear)
  const [members, setMembers] = useState<GroupMemberWithRating[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [rating, setRating] = useState(false)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const [openId, setOpenId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<SortKey>('name')

  const isCurrentMonth = month === thisMonth && year === thisYear
  const monthLabel = `${MONTHS[month - 1]} ${year}`

  const loadMembers = useCallback(() => {
    setLoading(true)
    setFailed(false)
    workforceRatingService
      .getGroupMembers(groupId, month, year)
      .then((data) => {
        setMembers(data)
        setDrafts(Object.fromEntries(data.map((m) => [m._id, toDraft(m.rating)])))
        setOpenId(null)
        onCount?.(data.length)
      })
      .catch(() => setFailed(true))
      .finally(() => setLoading(false))
    // onCount is a display callback; reloading on its identity would loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupId, month, year])

  useEffect(() => {
    loadMembers()
  }, [loadMembers])

  const toggleRating = () => {
    const on = !rating
    setRating(on)
    setFilter(on && members.some((m) => !m.rating) ? 'todo' : 'all')
    if (!on) {
      // Outside rating the page always shows the current month.
      setMonth(thisMonth)
      setYear(thisYear)
    }
  }

  const prevMonth = () => {
    if (month === 1) { setMonth(12); setYear(year - 1) }
    else setMonth(month - 1)
  }
  const nextMonth = () => {
    if (isCurrentMonth) return
    if (month === 12) { setMonth(1); setYear(year + 1) }
    else setMonth(month + 1)
  }

  const total = members.length
  const active = members.filter((m) => m.isActive).length
  const ratedCount = members.filter((m) => m.rating).length
  const todoCount = total - ratedCount
  const avgRating =
    ratedCount > 0
      ? (members.reduce((s, m) => s + (m.rating?.overallRating || 0), 0) / ratedCount).toFixed(1)
      : null

  const sorted = useMemo(() => {
    const byName = (a: GroupMemberWithRating, b: GroupMemberWithRating) => fullName(a).localeCompare(fullName(b))
    const ratio = (m: GroupMemberWithRating) => (m.weeksExpected ? m.weeksPresent / m.weeksExpected : -1)
    return [...members].sort((a, b) => {
      if (sort === 'attendance') return ratio(a) - ratio(b) || byName(a, b)
      if (sort === 'rating')
        return (b.rating?.overallRating ?? -1) - (a.rating?.overallRating ?? -1) || byName(a, b)
      return byName(a, b)
    })
  }, [members, sort])

  const filtered = useMemo(
    () =>
      sorted.filter((m) => {
        if (!matchesSearch(m, search)) return false
        if (filter === 'active') return m.isActive
        if (filter === 'inactive') return !m.isActive
        if (filter === 'todo') return !m.rating
        if (filter === 'done') return !!m.rating
        return true
      }),
    [sorted, search, filter],
  )

  const paging = usePaging(filtered.length, `${search}|${filter}|${sort}|${month}|${year}|${rating}`)
  const visible = filtered.slice(paging.start, paging.end)

  /** The next member still to rate after `memberId` (or the first, with no id), wrapping round. */
  const nextUnrated = (memberId?: string) => {
    const idx = memberId ? sorted.findIndex((m) => m._id === memberId) : -1
    const order = [...sorted.slice(idx + 1), ...sorted.slice(0, Math.max(idx, 0))]
    return order.find((m) => !m.rating) || null
  }

  const save = async (memberId: string, thenNext: boolean) => {
    const d = drafts[memberId]
    if (!d || !overallOf(d)) return
    const next = nextUnrated(memberId)

    setSavingId(memberId)
    try {
      await workforceRatingService.rateMember({
        memberId,
        groupId,
        month,
        year,
        commitment: d.commitment,
        character: d.character,
        competence: d.competence,
        commitmentNote: d.commitmentNote || undefined,
        characterNote: d.characterNote || undefined,
        competenceNote: d.competenceNote || undefined,
        notes: d.notes || undefined,
      })
      const existing = members.find((m) => m._id === memberId)?.rating
      const saved: WorkforceRatingItem = { _id: existing?._id ?? memberId, ...d, overallRating: overallOf(d)! }
      // Update in place so the page keeps its position instead of reloading.
      setMembers((prev) => prev.map((m) => (m._id === memberId ? { ...m, rating: saved } : m)))
      showToast.success('Rating saved')
      setOpenId(thenNext && next ? next._id : null)
    } catch (err: any) {
      showToast.error(err?.response?.data?.message || 'Could not save the rating. Please try again.')
    } finally {
      setSavingId(null)
    }
  }

  if (loading && members.length === 0) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-[#13A89E]" />
      </div>
    )
  }

  if (failed) {
    return (
      <div className="text-center py-12 text-gray-500 dark:text-gray-400">
        <p className="text-sm">Could not load the members of this group.</p>
        <button
          type="button"
          onClick={loadMembers}
          className="mt-3 inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Try again
        </button>
      </div>
    )
  }

  if (total === 0) {
    return (
      <div className="text-center py-16 text-gray-500 dark:text-gray-400">
        <Users className="w-10 h-10 mx-auto mb-2 opacity-40" />
        <p className="text-sm font-medium">No members in this group yet</p>
        <p className="text-xs mt-1">Members appear here once they are added to the group.</p>
      </div>
    )
  }

  const stats = [
    { label: 'Members', value: total, icon: Users, accent: 'text-[#13A89E]', bg: 'bg-[#E7F4F2] dark:bg-[#13A89E]/10' },
    { label: 'Active', value: active, icon: UserCheck, accent: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
    { label: 'Inactive', value: total - active, icon: UserX, accent: 'text-red-600 dark:text-red-400', bg: 'bg-red-50 dark:bg-red-900/20' },
    { label: 'Average rating', value: avgRating ?? '—', icon: Star, accent: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-900/20' },
  ]
  const allDone = todoCount === 0
  const pct = Math.round((ratedCount / total) * 100)
  const openMember = openId ? members.find((m) => m._id === openId) : undefined
  const openDraft = openId ? drafts[openId] : undefined

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((st) => (
          <div
            key={st.label}
            className="flex items-center gap-3 p-3.5 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700"
          >
            <div className={`w-11 h-11 rounded-xl ${st.bg} flex items-center justify-center flex-shrink-0`}>
              <st.icon className={`w-5 h-5 ${st.accent}`} />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-semibold text-gray-900 dark:text-white leading-tight tabular-nums">{st.value}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{st.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Rating switch */}
      <div
        className={`p-3.5 rounded-xl border transition-colors ${
          rating
            ? 'bg-[#F3FAF9] dark:bg-[#13A89E]/5 border-[#13A89E]/30'
            : 'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700'
        }`}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={rating}
            aria-label="Rate members"
            onClick={toggleRating}
            className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${
              rating ? 'bg-[#13A89E]' : 'bg-gray-200 dark:bg-gray-600'
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                rating ? 'translate-x-5' : ''
              }`}
            />
          </button>
          <button type="button" onClick={toggleRating} className="min-w-0 flex-1 text-left" tabIndex={-1}>
            <p className="text-sm font-semibold text-gray-900 dark:text-white">Rate members</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {rating
                ? 'Select a member, or rate everyone in turn.'
                : allDone
                  ? `Everyone is rated for ${monthLabel}. Turn on to review or change a rating.`
                  : `${todoCount} of ${total} still to rate for ${monthLabel}. Turn on to rate them here.`}
            </p>
          </button>
          {rating && !allDone && (
            <button
              type="button"
              onClick={() => setOpenId(nextUnrated()?._id ?? null)}
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#13A89E] hover:bg-[#0f8f86] text-white text-xs font-semibold transition flex-shrink-0"
            >
              Rate all ({todoCount})
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {rating && (
          <div className="mt-3 pt-3 border-t border-[#13A89E]/15 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="inline-flex items-center justify-between rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex-shrink-0">
              <button
                type="button"
                onClick={prevMonth}
                aria-label="Previous month"
                className="p-1.5 rounded-l-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition"
              >
                <ChevronLeft className="w-4 h-4 text-gray-600 dark:text-gray-300" />
              </button>
              <span className="px-2 text-sm font-semibold text-gray-900 dark:text-white whitespace-nowrap min-w-[8.5rem] text-center">
                {monthLabel}
              </span>
              <button
                type="button"
                onClick={nextMonth}
                disabled={isCurrentMonth}
                aria-label="Next month"
                className="p-1.5 rounded-r-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <ChevronRight className="w-4 h-4 text-gray-600 dark:text-gray-300" />
              </button>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className={`inline-flex items-center gap-1 font-medium ${allDone ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-700 dark:text-gray-200'}`}>
                  {allDone && <CheckCircle2 className="w-3.5 h-3.5" />}
                  {allDone ? 'Everyone is rated' : `${todoCount} left to rate`}
                </span>
                <span className="text-gray-500 dark:text-gray-400 tabular-nums whitespace-nowrap">
                  {ratedCount} of {total} done
                </span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-white dark:bg-gray-700 ring-1 ring-gray-100 dark:ring-gray-700 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${allDone ? 'bg-emerald-500' : 'bg-[#13A89E]'}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
            {!allDone && (
              <button
                type="button"
                onClick={() => setOpenId(nextUnrated()?._id ?? null)}
                className="sm:hidden inline-flex items-center justify-center gap-1.5 h-10 rounded-lg bg-[#13A89E] hover:bg-[#0f8f86] text-white text-sm font-semibold transition"
              >
                Rate all ({todoCount})
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Members */}
      <div className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center gap-2">
          <SearchBox value={search} onChange={setSearch} />
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <Segmented<Filter>
              label="Filter members"
              value={filter}
              onChange={setFilter}
              options={
                rating
                  ? [
                      { key: 'todo', label: 'To rate', count: todoCount },
                      { key: 'done', label: 'Rated', count: ratedCount },
                      { key: 'all', label: 'All', count: total },
                    ]
                  : [
                      { key: 'all', label: 'All', count: total },
                      { key: 'active', label: 'Active', count: active },
                      { key: 'inactive', label: 'Inactive', count: total - active },
                    ]
              }
            />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              aria-label="Sort members"
              className="h-9 pl-2.5 pr-7 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-xs text-gray-600 dark:text-gray-300 focus:ring-2 focus:ring-[#13A89E]/30 focus:border-[#13A89E] outline-none flex-shrink-0"
            >
              <option value="name">Sort: Name</option>
              <option value="attendance">Sort: Lowest attendance</option>
              <option value="rating">Sort: Highest rating</option>
            </select>
          </div>
        </div>

        <div className={`grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 ${loading ? 'opacity-50 pointer-events-none' : ''}`}>
          {visible.map((m) => {
            const draft = drafts[m._id]
            const dirty = !!draft && !sameDraft(draft, toDraft(m.rating))
            return (
              <MemberCard
                key={m._id}
                member={m}
                onClick={() => (rating ? setOpenId(m._id) : navigate(`/members/${m._id}`))}
                trailing={
                  rating && dirty ? (
                    <span className="px-2 py-1 rounded-lg bg-amber-50 dark:bg-amber-900/30 text-[11px] font-medium text-amber-700 dark:text-amber-300 flex-shrink-0">
                      Not saved
                    </span>
                  ) : m.rating ? (
                    <RatingChip value={m.rating.overallRating} />
                  ) : rating ? (
                    <span className="h-8 px-3 inline-flex items-center rounded-lg bg-[#E7F4F2] dark:bg-[#13A89E]/10 text-xs font-semibold text-[#13A89E] group-hover:bg-[#13A89E] group-hover:text-white transition flex-shrink-0">
                      Rate
                    </span>
                  ) : (
                    <ChevronRight className="w-4 h-4 text-gray-300 dark:text-gray-600 group-hover:text-[#13A89E] transition flex-shrink-0" />
                  )
                }
              />
            )
          })}
        </div>

        {filtered.length === 0 && (
          <div className="py-10 text-center text-sm text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700">
            {filter === 'todo' && !search ? (
              <>
                <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-500" />
                Everyone is rated for {monthLabel}.{' '}
                <button type="button" onClick={() => setFilter('all')} className="font-medium text-[#13A89E] hover:text-[#0A544F]">
                  Review ratings
                </button>
              </>
            ) : (
              <>
                No members match.{' '}
                <button
                  type="button"
                  onClick={() => { setSearch(''); setFilter('all') }}
                  className="font-medium text-[#13A89E] hover:text-[#0A544F]"
                >
                  Clear search and filter
                </button>
              </>
            )}
          </div>
        )}
        <ListFooter total={filtered.length} paging={paging} />
      </div>

      <AnimatePresence>
        {openMember && openDraft && (
          <RatingSheet
            key="sheet"
            member={openMember}
            draft={openDraft}
            saved={sameDraft(openDraft, toDraft(openMember.rating))}
            position={monthLabel}
            hasNext={!!nextUnrated(openMember._id)}
            saving={savingId === openMember._id}
            onChange={(field, value) =>
              setDrafts((prev) => ({ ...prev, [openMember._id]: { ...prev[openMember._id], [field]: value } }))
            }
            onSave={(thenNext) => save(openMember._id, thenNext)}
            onSkip={() => setOpenId(nextUnrated(openMember._id)?._id ?? null)}
            onClose={() => setOpenId(null)}
            onProfile={() => navigate(`/members/${openMember._id}`)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
