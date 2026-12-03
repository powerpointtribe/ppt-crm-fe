import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Users,
  ClipboardCheck,
  TrendingUp,
  CalendarClock,
  Calendar,
  ExternalLink,
  Clock,
  BarChart3,
  Copy,
  Check,
} from 'lucide-react'
import { serviceAttendanceService } from '@/services/service-attendance'
import type {
  AttendanceStats,
  ServiceScheduleItem,
} from '@/services/service-attendance'
import { SERVICE_TYPE_LABELS } from '@/services/service-attendance'
import { showToast } from '@/utils/toast'

interface GroupOverview {
  _id: string
  name: string
  type: string
  memberCount: number
  leader: string | null
  totalMeetings: number
  lastMeetingDate: string | null
  avgAttendanceRate: number
}

interface ServiceSession {
  serviceDate: string
  serviceType: string
  serviceTitle: string | null
  totalCheckedIn: number
  totalPresent: number
  totalLate: number
  totalAbsent: number
  total: number
}

interface TrendPoint {
  year: number
  month: number
  week: number
  uniqueMembers: number
  totalCheckIns: number
}

const FREQ_LABELS: Record<string, string> = {
  weekly: 'Every week',
  biweekly: 'Every 2 weeks',
  monthly_first: '1st of month',
  monthly_second: '2nd of month',
  monthly_third: '3rd of month',
  monthly_fourth: '4th of month',
  monthly_last: 'Last of month',
}

export default function AttendanceOverview() {
  const [stats, setStats] = useState<AttendanceStats | null>(null)
  const [schedules, setSchedules] = useState<ServiceScheduleItem[]>([])
  const [sessions, setSessions] = useState<ServiceSession[]>([])
  const [groups, setGroups] = useState<GroupOverview[]>([])
  const [trends, setTrends] = useState<TrendPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    loadAll()
  }, [])

  const loadAll = async () => {
    setLoading(true)
    try {
      const [statsData, schedulesData, sessionsData, meetingData, trendsData] =
        await Promise.allSettled([
          serviceAttendanceService.getStats(),
          serviceAttendanceService.getSchedules(),
          serviceAttendanceService.getServiceSessions({ limit: 6 }),
          serviceAttendanceService.getGroupMeetingOverview(),
          serviceAttendanceService.getTrends({ months: 3 }),
        ])

      if (statsData.status === 'fulfilled') setStats(statsData.value)
      if (schedulesData.status === 'fulfilled') setSchedules(schedulesData.value)
      if (sessionsData.status === 'fulfilled') setSessions(sessionsData.value.data)
      if (meetingData.status === 'fulfilled') setGroups(meetingData.value.groups)
      if (trendsData.status === 'fulfilled') setTrends(trendsData.value)
    } catch {
      showToast.error('Failed to load attendance overview')
    } finally {
      setLoading(false)
    }
  }

  const totalMeetings = groups.reduce((s, g) => s + g.totalMeetings, 0)
  const avgGroupRate =
    groups.length > 0
      ? Math.round(groups.reduce((s, g) => s + g.avgAttendanceRate, 0) / groups.length)
      : 0
  const activeGroups = groups.filter((g) => g.totalMeetings > 0).length

  const rateColor = (rate: number) => {
    if (rate >= 75) return 'text-emerald-600 dark:text-emerald-400'
    if (rate >= 50) return 'text-amber-600 dark:text-amber-400'
    return 'text-red-500 dark:text-red-400'
  }

  const rateBg = (rate: number) => {
    if (rate >= 75) return 'bg-emerald-500'
    if (rate >= 50) return 'bg-amber-500'
    return 'bg-red-500'
  }

  const SCOPE_LABELS: Record<string, string> = { global: 'global', branch: 'campus', group: 'group' }
  const scopeBadge = (scope: string) => {
    switch (scope) {
      case 'global':
        return 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/20 dark:text-indigo-400'
      case 'branch':
        return 'bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400'
      case 'group':
        return 'bg-sky-50 text-sky-700 dark:bg-sky-900/20 dark:text-sky-400'
      default:
        return 'bg-gray-50 text-gray-700 dark:bg-gray-900/20 dark:text-gray-400'
    }
  }

  const maxCheckIns = trends.length > 0 ? Math.max(...trends.map((t) => t.totalCheckIns), 1) : 1
  const publicLink = `${window.location.origin}/meeting-attendance`

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicLink)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      showToast.error('Failed to copy link')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-7 h-7 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* ── Stat cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: 'Service Check-ins',
            value: stats?.totalRecords ?? 0,
            icon: ClipboardCheck,
            color: 'text-indigo-600 dark:text-indigo-400',
            bg: 'bg-indigo-50 dark:bg-indigo-900/20',
          },
          {
            label: 'Unique Members',
            value: stats?.uniqueMembers ?? 0,
            icon: Users,
            color: 'text-blue-600 dark:text-blue-400',
            bg: 'bg-blue-50 dark:bg-blue-900/20',
          },
          {
            label: 'Group Meetings',
            value: totalMeetings,
            icon: Calendar,
            color: 'text-emerald-600 dark:text-emerald-400',
            bg: 'bg-emerald-50 dark:bg-emerald-900/20',
          },
          {
            label: 'Avg Meeting Rate',
            value: `${avgGroupRate}%`,
            icon: TrendingUp,
            color: rateColor(avgGroupRate),
            bg:
              avgGroupRate >= 75
                ? 'bg-emerald-50 dark:bg-emerald-900/20'
                : avgGroupRate >= 50
                  ? 'bg-amber-50 dark:bg-amber-900/20'
                  : 'bg-red-50 dark:bg-red-900/20',
          },
        ].map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-4"
          >
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg ${card.bg} flex items-center justify-center shrink-0`}>
                <card.icon className={`w-5 h-5 ${card.color}`} />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{card.label}</p>
                <p className={`text-xl font-bold ${card.color}`}>{card.value}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* ── Weekly trend sparkline (full width) ── */}
      {trends.length > 1 && (
        <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-4">
          <div className="flex items-center gap-2 mb-3">
            <BarChart3 className="w-4 h-4 text-indigo-500" />
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
              Weekly Check-ins
            </h3>
            <span className="text-[11px] text-gray-400 ml-auto">Last 3 months</span>
          </div>
          <div className="flex items-end gap-[3px] h-16">
            {trends.map((t, i) => {
              const h = Math.max((t.totalCheckIns / maxCheckIns) * 100, 4)
              return (
                <div
                  key={i}
                  className="flex-1 group relative cursor-default"
                  title={`W${t.week}: ${t.totalCheckIns} check-ins, ${t.uniqueMembers} members`}
                >
                  <div
                    className="w-full bg-indigo-500/80 dark:bg-indigo-400/80 rounded-sm transition-all hover:bg-indigo-600 dark:hover:bg-indigo-300"
                    style={{ height: `${h}%` }}
                  />
                </div>
              )
            })}
          </div>
          <div className="flex justify-between mt-1 text-[10px] text-gray-400">
            <span>{trends[0] ? `W${trends[0].week}` : ''}</span>
            <span>{trends[trends.length - 1] ? `W${trends[trends.length - 1].week}` : ''}</span>
          </div>
        </div>
      )}

      {/* ── Main content — 2-col on desktop ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Services */}
        <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700 flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-indigo-500" />
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
              Recent Services
            </h3>
          </div>
          {sessions.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <ClipboardCheck className="w-8 h-8 text-gray-200 dark:text-gray-700 mx-auto mb-2" />
              <p className="text-xs text-gray-400">No service sessions recorded yet</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50 dark:divide-gray-700/50">
              {sessions.map((s, i) => {
                const rate =
                  s.total > 0
                    ? Math.round(((s.totalPresent + s.totalLate) / s.total) * 100)
                    : 0
                return (
                  <div
                    key={i}
                    className="px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                          {s.serviceTitle ||
                            SERVICE_TYPE_LABELS[s.serviceType] ||
                            s.serviceType}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                          <Calendar className="w-3 h-3" />
                          <span>
                            {new Date(s.serviceDate).toLocaleDateString('en-GB', {
                              weekday: 'short',
                              day: 'numeric',
                              month: 'short',
                            })}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs tabular-nums text-gray-500">
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                            {s.totalPresent + s.totalLate}
                          </span>
                          /{s.total}
                        </span>
                        <div className="w-10 h-1.5 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${rateBg(rate)}`}
                            style={{ width: `${rate}%` }}
                          />
                        </div>
                        <span className={`text-xs font-semibold tabular-nums w-8 text-right ${rateColor(rate)}`}>
                          {rate}%
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Group Meeting Summary */}
        <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-purple-500" />
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                Group Meetings
              </h3>
            </div>
            <span className="text-xs text-gray-400">
              {activeGroups}/{groups.length} active
            </span>
          </div>
          {groups.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <Users className="w-8 h-8 text-gray-200 dark:text-gray-700 mx-auto mb-2" />
              <p className="text-xs text-gray-400">No groups found</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50 dark:divide-gray-700/50">
              {groups
                .sort((a, b) => b.avgAttendanceRate - a.avgAttendanceRate)
                .slice(0, 8)
                .map((g) => (
                  <div
                    key={g._id}
                    className="px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition flex items-center gap-3"
                  >
                    <span
                      className={`inline-flex items-center justify-center w-5 h-5 text-[10px] font-bold rounded shrink-0 ${
                        g.type === 'district'
                          ? 'bg-purple-50 text-purple-600 dark:bg-purple-900/20 dark:text-purple-400'
                          : 'bg-sky-50 text-sky-600 dark:bg-sky-900/20 dark:text-sky-400'
                      }`}
                    >
                      {g.type === 'district' ? 'D' : 'U'}
                    </span>
                    <span className="text-sm text-gray-900 dark:text-white truncate flex-1 min-w-0">
                      {g.name}
                    </span>
                    <span className="text-xs text-gray-400 tabular-nums shrink-0">
                      {g.totalMeetings}
                    </span>
                    {g.totalMeetings > 0 ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="w-10 h-1.5 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${rateBg(g.avgAttendanceRate)}`}
                            style={{ width: `${g.avgAttendanceRate}%` }}
                          />
                        </div>
                        <span
                          className={`text-xs font-semibold w-8 text-right tabular-nums ${rateColor(g.avgAttendanceRate)}`}
                        >
                          {g.avgAttendanceRate}%
                        </span>
                      </div>
                    ) : (
                      <span className="text-[11px] text-gray-300 dark:text-gray-600 shrink-0 w-[72px] text-right">
                        —
                      </span>
                    )}
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Bottom row — schedules + by-type ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Active Schedules */}
        <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-indigo-500" />
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                Active Schedules
              </h3>
            </div>
            <span className="text-xs text-gray-400">{schedules.length} active</span>
          </div>
          {schedules.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <CalendarClock className="w-8 h-8 text-gray-200 dark:text-gray-700 mx-auto mb-2" />
              <p className="text-xs text-gray-400">No schedules configured yet</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50 dark:divide-gray-700/50">
              {schedules.slice(0, 5).map((s) => (
                <div
                  key={s._id}
                  className="px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {s.name}
                    </span>
                    <span
                      className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded shrink-0 ${scopeBadge(s.scope)}`}
                    >
                      {SCOPE_LABELS[s.scope] || s.scope}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1 text-xs text-gray-500 dark:text-gray-400">
                    <span className="capitalize">{s.dayOfWeek}</span>
                    <span className="text-gray-300 dark:text-gray-600">·</span>
                    <span>{s.time}</span>
                    <span className="text-gray-300 dark:text-gray-600">·</span>
                    <span>{FREQ_LABELS[s.frequency] || s.frequency}</span>
                    <span className="text-gray-300 dark:text-gray-600">·</span>
                    <Clock className="w-3 h-3" />
                    <span>{s.attendanceWindowHours}h</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Attendance by Service Type */}
        <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-4">
          <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
            By Service Type
          </h4>
          {stats && stats.byServiceType.length > 0 ? (
            <div className="space-y-2.5">
              {stats.byServiceType
                .sort((a, b) => b.count - a.count)
                .slice(0, 6)
                .map((item) => {
                  const pct =
                    stats.totalRecords > 0
                      ? Math.round((item.count / stats.totalRecords) * 100)
                      : 0
                  return (
                    <div key={item._id} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-700 dark:text-gray-300 truncate">
                          {SERVICE_TYPE_LABELS[item._id] || item._id}
                        </span>
                        <span className="text-gray-500 tabular-nums ml-2 shrink-0">
                          {item.count}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-indigo-500 dark:bg-indigo-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
            </div>
          ) : (
            <div className="py-6 text-center">
              <BarChart3 className="w-8 h-8 text-gray-200 dark:text-gray-700 mx-auto mb-2" />
              <p className="text-xs text-gray-400">No data yet</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Public attendance link ── */}
      <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center shrink-0">
            <ExternalLink className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-gray-900 dark:text-white">
              Public Attendance Link
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
              Share with leaders to mark attendance from their devices
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy link'}
          </button>
          <a
            href={publicLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Open
          </a>
        </div>
      </div>
    </div>
  )
}
