import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CalendarCheck,
  ChevronDown,
  ClipboardCheck,
  ExternalLink,
  Loader2,
  Percent,
  Plus,
  UserCheck,
  Users,
} from 'lucide-react'
import { serviceAttendanceService } from '@/services/service-attendance'
import { ListFooter, Segmented, usePaging } from '@/components/ui/Listing'
import { showToast } from '@/utils/toast'
import type { Campus } from '@/hooks/useCampus'
import {
  card,
  Chip,
  DateTile,
  EmptyState,
  isoWeekStart,
  ListSkeleton,
  primaryButton,
  quietButton,
  rateTone,
  serviceLabel,
  shortDate,
  StatCards,
  Turnout,
} from './parts'
import NewSessionSheet from './NewSessionSheet'
import SessionDetail, { type Session } from './SessionDetail'

type Filter = 'all' | 'services' | 'meetings'
type Week = { key: string; start: Date; checkIns: number; people: number }
type History = { date: string; present: number; absent: number; total: number; rate: number }

const DAYS = 30

export default function AttendanceHome({ campus }: { campus: Campus }) {
  const { campusId, campusName } = campus

  const [filter, setFilter] = useState<Filter>('all')
  const [sessions, setSessions] = useState<Session[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const paging = usePaging(total, `${campusId}|${filter}`)

  const [summary, setSummary] = useState<{
    checkIns: number
    people: number
    byService: { type: string; count: number }[]
    meetings: number
    turnout: number | null
    weeks: Week[]
  } | null>(null)

  const [active, setActive] = useState<Session | null>(null)
  const [creating, setCreating] = useState(false)

  const [openGroup, setOpenGroup] = useState<string | null>(null)
  const [history, setHistory] = useState<Record<string, History[]>>({})
  const [historyLoading, setHistoryLoading] = useState<string | null>(null)

  const loadSummary = useCallback(async () => {
    if (!campusId) return
    const since = new Date(Date.now() - DAYS * 86400000).toISOString().split('T')[0]
    const [stats, groups, trends] = await Promise.all([
      serviceAttendanceService.getStats(since, undefined, campusId).catch(() => null),
      serviceAttendanceService.getGroupMeetingOverview(campusId).catch(() => null),
      serviceAttendanceService.getTrends({ months: 3, branch: campusId }).catch(() => []),
    ])

    // Twelve weeks ending this week, so quiet weeks still show as gaps.
    const byWeek = new Map<string, Week>()
    const now = new Date()
    const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
    monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() || 7) - 1))
    for (let i = 0; i < 12; i++) {
      const start = new Date(monday)
      start.setUTCDate(monday.getUTCDate() - i * 7)
      const key = start.toISOString().slice(0, 10)
      byWeek.set(key, { key, start, checkIns: 0, people: 0 })
    }
    for (const t of trends || []) {
      const start = isoWeekStart(t.year, t.week)
      const key = start.toISOString().slice(0, 10)
      const w = byWeek.get(key)
      if (!w) continue
      w.checkIns += t.totalCheckIns || 0
      w.people = Math.max(w.people, t.uniqueMembers || 0)
    }
    const met = (groups?.groups || []).filter((g) => g.totalMeetings > 0)

    setSummary({
      checkIns: stats?.totalRecords ?? 0,
      people: stats?.uniqueMembers ?? 0,
      byService: ((stats?.byServiceType || []) as any[])
        .map((s) => ({ type: s.serviceType ?? s._id, count: s.count }))
        .filter((s) => s.count > 0),
      meetings: met.reduce((n, g) => n + g.totalMeetings, 0),
      turnout: met.length
        ? Math.round(met.reduce((n, g) => n + (g.avgAttendanceRate || 0), 0) / met.length)
        : null,
      weeks: [...byWeek.values()].sort((a, b) => a.key.localeCompare(b.key)),
    })
  }, [campusId])

  const loadSessions = useCallback(async () => {
    if (!campusId) return
    setLoading(true)
    try {
      const result = await serviceAttendanceService.getRecentActivity({
        branch: campusId,
        limit: paging.size,
        page: paging.page,
        filter,
      })
      setSessions(result.data || [])
      setTotal(result.total || 0)
    } catch {
      setSessions([])
      setTotal(0)
    } finally {
      setLoading(false)
    }
  }, [campusId, filter, paging.page, paging.size])

  useEffect(() => {
    setSummary(null)
    loadSummary()
  }, [loadSummary])

  useEffect(() => {
    loadSessions()
  }, [loadSessions])

  const toggleHistory = async (groupId: string) => {
    if (openGroup === groupId) return setOpenGroup(null)
    setOpenGroup(groupId)
    if (history[groupId]) return
    setHistoryLoading(groupId)
    try {
      const data = await serviceAttendanceService.getGroupMeetingHistory(groupId, 10)
      setHistory((prev) => ({ ...prev, [groupId]: data }))
    } catch {
      showToast.error('Could not load the meeting history')
    } finally {
      setHistoryLoading(null)
    }
  }

  const stats = useMemo(
    () => [
      { label: `Check-ins in ${DAYS} days`, value: summary ? summary.checkIns.toLocaleString() : '–', icon: ClipboardCheck },
      { label: `People in ${DAYS} days`, value: summary ? summary.people.toLocaleString() : '–', icon: UserCheck },
      { label: 'Group meetings', value: summary ? summary.meetings.toLocaleString() : '–', icon: CalendarCheck },
      { label: 'Meeting turnout', value: summary?.turnout != null ? `${summary.turnout}%` : '–', icon: Percent },
    ],
    [summary],
  )

  if (active) {
    return (
      <SessionDetail
        session={active}
        campusId={campusId}
        campusName={campusName}
        onBack={() => {
          setActive(null)
          loadSessions()
          loadSummary()
        }}
      />
    )
  }

  const maxWeek = Math.max(1, ...(summary?.weeks || []).map((w) => w.checkIns))
  const maxService = Math.max(1, ...(summary?.byService || []).map((s) => s.count))

  return (
    <div className="space-y-4">
      <StatCards stats={stats} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <section className={`p-4 lg:col-span-2 ${card}`}>
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Weekly check-ins</h3>
            <span className="text-xs text-gray-400">Last 12 weeks</span>
          </div>
          {!summary ? (
            <div className="mt-3 h-32 rounded-lg bg-gray-50 dark:bg-gray-700/40 animate-pulse" />
          ) : summary.weeks.every((w) => w.checkIns === 0) ? (
            <p className="mt-3 h-32 flex items-center justify-center text-xs text-gray-400">
              No check-ins in the last 12 weeks
            </p>
          ) : (
            <div className="mt-3 flex items-end gap-1.5 h-32">
              {summary.weeks.map((w, i) => (
                <div
                  key={w.key}
                  className="flex-1 min-w-0 h-full flex flex-col items-center justify-end gap-1"
                  title={`Week of ${shortDate(w.key)}: ${w.checkIns} check-ins`}
                >
                  <span className="text-[10px] font-medium text-gray-500 dark:text-gray-400 tabular-nums leading-none h-2.5">
                    {w.checkIns || ''}
                  </span>
                  <div
                    className={`w-full max-w-[28px] rounded-t-md ${
                      w.checkIns === 0
                        ? 'bg-gray-100 dark:bg-gray-700'
                        : i === summary.weeks.length - 1
                          ? 'bg-[#13A89E]'
                          : 'bg-[#13A89E]/35'
                    }`}
                    style={{ height: `${w.checkIns ? Math.max(6, (w.checkIns / maxWeek) * 78) : 2}%` }}
                  />
                  <span className={`text-[10px] text-gray-400 leading-none whitespace-nowrap h-2.5 ${(summary.weeks.length - 1 - i) % 2 ? 'invisible sm:visible' : ''}`}>
                    {w.start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={`p-4 ${card}`}>
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">By service</h3>
            <span className="text-xs text-gray-400">Last {DAYS} days</span>
          </div>
          {!summary ? (
            <div className="mt-3 h-32 rounded-lg bg-gray-50 dark:bg-gray-700/40 animate-pulse" />
          ) : summary.byService.length === 0 ? (
            <p className="mt-3 h-32 flex items-center justify-center text-xs text-gray-400">
              Nothing recorded yet
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {summary.byService.slice(0, 5).map((s) => (
                <li key={s.type}>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-gray-600 dark:text-gray-300">{serviceLabel(s.type)}</span>
                    <span className="font-semibold text-gray-900 dark:text-white tabular-nums">{s.count}</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
                    <div className="h-full rounded-full bg-[#13A89E]" style={{ width: `${(s.count / maxService) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented
          label="Show"
          value={filter}
          onChange={setFilter}
          options={[
            { key: 'all', label: 'All' },
            { key: 'services', label: 'Services' },
            { key: 'meetings', label: 'Group meetings' },
          ]}
        />
        <div className="flex items-center gap-2">
          <a href="/meeting-attendance" target="_blank" rel="noopener noreferrer" className={quietButton}>
            <ExternalLink className="w-3.5 h-3.5" />
            Leader link
          </a>
          <button type="button" onClick={() => setCreating(true)} className={primaryButton}>
            <Plus className="w-4 h-4" />
            Take attendance
          </button>
        </div>
      </div>

      {loading && sessions.length === 0 ? (
        <ListSkeleton />
      ) : sessions.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No attendance yet"
          hint={campusName ? `Nothing has been recorded for ${campusName}.` : 'Nothing has been recorded.'}
          action={
            <button type="button" onClick={() => setCreating(true)} className={primaryButton}>
              <Plus className="w-4 h-4" />
              Take attendance
            </button>
          }
        />
      ) : (
        <div className={`space-y-2 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          {sessions.map((s) => {
            const meeting = s.kind === 'meeting'
            const title = meeting
              ? s.groupName || 'Group meeting'
              : s.serviceTitle || serviceLabel(s.serviceType)
            const detail = meeting
              ? `${s.groupType === 'district' ? 'District' : 'Unit'} meeting`
              : s.serviceTitle
                ? serviceLabel(s.serviceType)
                : null
            const open = meeting && openGroup === s.groupId
            return (
              <div key={`${s.kind}-${s.serviceDate}-${s.serviceType}-${s.groupId || ''}-${s.serviceTitle || ''}`}>
                <button
                  type="button"
                  onClick={() => (meeting ? s.groupId && toggleHistory(s.groupId) : setActive(s))}
                  aria-expanded={meeting ? open : undefined}
                  className={`w-full flex items-center gap-3 p-3.5 text-left ${card} hover:border-[#13A89E]/30 hover:shadow-sm transition ${
                    open ? 'rounded-b-none' : ''
                  }`}
                >
                  <DateTile date={s.serviceDate} muted={meeting} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{title}</p>
                      <span className="hidden sm:inline-flex"><Chip>{meeting ? 'Meeting' : 'Service'}</Chip></span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                      {shortDate(s.serviceDate)}
                      {detail ? ` · ${detail}` : ''}
                    </p>
                  </div>
                  <Turnout present={s.totalPresent} total={s.total} />
                  <ChevronDown
                    className={`w-4 h-4 text-gray-300 dark:text-gray-600 flex-shrink-0 transition-transform ${
                      meeting ? (open ? 'rotate-180' : '') : '-rotate-90'
                    }`}
                  />
                </button>
                {open && s.groupId && (
                  <MeetingHistory rows={history[s.groupId]} loading={historyLoading === s.groupId} />
                )}
              </div>
            )
          })}
          <ListFooter total={total} paging={paging} noun="Sessions" />
        </div>
      )}

      {creating && (
        <NewSessionSheet
          campus={campus}
          onClose={() => setCreating(false)}
          onStart={(session) => {
            setCreating(false)
            setActive(session)
          }}
        />
      )}
    </div>
  )
}

export function MeetingHistory({ rows, loading }: { rows?: History[]; loading: boolean }) {
  return (
    <div className="px-3.5 py-2.5 bg-[#F3FAF9] dark:bg-gray-800/60 border border-t-0 border-gray-100 dark:border-gray-700 rounded-b-xl">
      {loading || !rows ? (
        <p className="flex items-center gap-2 py-1 text-xs text-gray-500">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#13A89E]" />
          Loading recent meetings
        </p>
      ) : rows.length === 0 ? (
        <p className="py-1 text-xs text-gray-500">No meetings recorded for this group yet.</p>
      ) : (
        <>
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            <Users className="w-3 h-3" />
            Recent meetings
          </p>
          <ul className="mt-1.5 divide-y divide-gray-200/70 dark:divide-gray-700">
            {rows.map((h) => (
              <li key={h.date} className="flex items-center justify-between gap-3 py-1.5 text-xs">
                <span className="text-gray-700 dark:text-gray-300">{shortDate(h.date)}</span>
                <span className="flex items-center gap-3 tabular-nums">
                  <span className="text-gray-500 dark:text-gray-400">
                    {h.present} of {h.total}
                  </span>
                  <span className={`w-9 text-right font-semibold ${rateTone(h.rate).text}`}>{h.rate}%</span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
