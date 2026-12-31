import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, Users } from 'lucide-react'
import { serviceAttendanceService } from '@/services/service-attendance'
import { ListFooter, SearchBox, Segmented, usePaging } from '@/components/ui/Listing'
import { showToast } from '@/utils/toast'
import type { Campus } from '@/hooks/useCampus'
import { card, EmptyState, GroupTile, ListSkeleton, rateTone, shortDate } from './parts'
import { MeetingHistory } from './AttendanceHome'

type Group = Awaited<ReturnType<typeof serviceAttendanceService.getGroupMeetingOverview>>['groups'][number]
type Kind = 'all' | 'district' | 'unit'

/** Every district and unit on the campus, with how its meetings are going. */
export default function AttendanceGroups({ campus }: { campus: Campus }) {
  const { campusId, campusName } = campus
  const [groups, setGroups] = useState<Group[] | null>(null)
  const [kind, setKind] = useState<Kind>('all')
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [history, setHistory] = useState<Record<string, any[]>>({})
  const [historyLoading, setHistoryLoading] = useState<string | null>(null)

  useEffect(() => {
    if (!campusId) return
    setGroups(null)
    serviceAttendanceService
      .getGroupMeetingOverview(campusId)
      .then((r) => setGroups(r.groups))
      .catch(() => setGroups([]))
  }, [campusId])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (groups || [])
      .filter((g) => kind === 'all' || g.type === kind)
      .filter((g) => !q || `${g.name} ${g.leader || ''}`.toLowerCase().includes(q))
      .sort((a, b) => (b.lastMeetingDate || '').localeCompare(a.lastMeetingDate || '') || a.name.localeCompare(b.name))
  }, [groups, kind, query])

  const paging = usePaging(visible.length, `${campusId}|${kind}|${query}`)
  const count = (k: Kind) => (groups || []).filter((g) => k === 'all' || g.type === k).length

  const toggle = async (id: string) => {
    if (open === id) return setOpen(null)
    setOpen(id)
    if (history[id]) return
    setHistoryLoading(id)
    try {
      const data = await serviceAttendanceService.getGroupMeetingHistory(id, 10)
      setHistory((prev) => ({ ...prev, [id]: data }))
    } catch {
      showToast.error('Could not load the meeting history')
    } finally {
      setHistoryLoading(null)
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          label="Group type"
          value={kind}
          onChange={setKind}
          options={[
            { key: 'all', label: 'All', count: count('all') },
            { key: 'district', label: 'Districts', count: count('district') },
            { key: 'unit', label: 'Units', count: count('unit') },
          ]}
        />
        <SearchBox value={query} onChange={setQuery} placeholder="Search by group or leader" />
      </div>

      {groups === null ? (
        <ListSkeleton />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Users}
          title={groups.length === 0 ? 'No districts or units yet' : 'No group matches'}
          hint={
            groups.length === 0
              ? campusName
                ? `${campusName} has no districts or units set up.`
                : undefined
              : 'Try a different filter or search.'
          }
        />
      ) : (
        <div className="space-y-2">
          {visible.slice(paging.start, paging.end).map((g) => {
            const isOpen = open === g._id
            const held = g.totalMeetings > 0
            const rate = Math.round(g.avgAttendanceRate || 0)
            return (
              <div key={g._id}>
                <button
                  type="button"
                  onClick={() => toggle(g._id)}
                  aria-expanded={isOpen}
                  className={`w-full flex items-center gap-3 p-3.5 text-left ${card} hover:border-[#13A89E]/30 hover:shadow-sm transition ${
                    isOpen ? 'rounded-b-none' : ''
                  }`}
                >
                  <GroupTile type={g.type} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{g.name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                      {g.type === 'district' ? 'District' : 'Unit'} · {g.memberCount}{' '}
                      {g.memberCount === 1 ? 'member' : 'members'}
                      {g.leader ? ` · ${g.leader}` : ' · No leader'}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    {held ? (
                      <>
                        <p className={`text-sm font-semibold tabular-nums ${rateTone(rate).text}`}>{rate}%</p>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 whitespace-nowrap">
                          {g.totalMeetings} {g.totalMeetings === 1 ? 'meeting' : 'meetings'}
                          <span className="hidden sm:inline">
                            {g.lastMeetingDate ? ` · last ${shortDate(g.lastMeetingDate)}` : ''}
                          </span>
                        </p>
                      </>
                    ) : (
                      <p className="text-xs text-gray-400">No meetings yet</p>
                    )}
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-gray-300 dark:text-gray-600 flex-shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && <MeetingHistory rows={history[g._id]} loading={historyLoading === g._id} />}
              </div>
            )
          })}
          <ListFooter total={visible.length} paging={paging} noun="Groups" />
        </div>
      )}
    </div>
  )
}
