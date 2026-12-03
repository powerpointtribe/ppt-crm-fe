import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Users,
  ClipboardCheck,
  TrendingUp,
  CalendarClock,
  Calendar,
  ExternalLink,
  ChevronRight,
  Clock,
  BarChart3,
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

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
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
          serviceAttendanceService.getServiceSessions({ limit: 8 }),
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

  // Build a simple sparkline from trends data
  const maxCheckIns = trends.length > 0 ? Math.max(...trends.map((t) => t.totalCheckIns), 1) : 1

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-7 h-7 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Stat cards */}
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
            label: 'Meeting Avg Rate',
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
              <div
                className={`w-10 h-10 rounded-lg ${card.bg} flex items-center justify-center`}
              >
                <card.icon className={`w-5 h-5 ${card.color}`} />
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">{card.label}</p>
                <p className={`text-xl font-bold ${card.color}`}>{card.value}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left column — schedules + trend */}
        <div className="lg:col-span-1 space-y-5">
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
              <div className="px-4 py-8 text-center">
                <CalendarClock className="w-8 h-8 text-gray-200 dark:text-gray-700 mx-auto mb-2" />
                <p className="text-xs text-gray-400">
                  No schedules configured yet
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50 dark:divide-gray-700/50">
                {schedules.slice(0, 6).map((s) => (
                  <div
                    key={s._id}
                    className="px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {s.name}
                      </span>
                      <span
                        className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded ${scopeBadge(s.scope)}`}
                      >
                        {s.scope}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                      <span className="capitalize">{s.dayOfWeek}</span>
                      <span>·</span>
                      <span>{s.time}</span>
                      <span>·</span>
                      <span>{FREQ_LABELS[s.frequency] || s.frequency}</span>
                    </div>
                    <div className="flex items-center gap-1 mt-1 text-[11px] text-gray-400">
                      <Clock className="w-3 h-3" />
                      <span>{s.attendanceWindowHours}h window</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Weekly Trend (sparkline) */}
          {trends.length > 1 && (
            <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-4">
              <div className="flex items-center gap-2 mb-3">
                <BarChart3 className="w-4 h-4 text-indigo-500" />
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                  Weekly Check-ins
                </h3>
                <span className="text-[11px] text-gray-400 ml-auto">Last 3 months</span>
              </div>
              <div className="flex items-end gap-1 h-20">
                {trends.map((t, i) => {
                  const h = Math.max((t.totalCheckIns / maxCheckIns) * 100, 4)
                  return (
                    <div
                      key={i}
                      className="flex-1 group relative"
                      title={`W${t.week}: ${t.totalCheckIns} check-ins, ${t.uniqueMembers} members`}
                    >
                      <div
                        className="w-full bg-indigo-500/80 dark:bg-indigo-400/80 rounded-t transition-all hover:bg-indigo-600 dark:hover:bg-indigo-300"
                        style={{ height: `${h}%` }}
                      />
                    </div>
                  )
                })}
              </div>
              <div className="flex justify-between mt-1 text-[10px] text-gray-400">
                <span>
                  {trends[0]
                    ? `W${trends[0].week}`
                    : ''}
                </span>
                <span>
                  {trends[trends.length - 1]
                    ? `W${trends[trends.length - 1].week}`
                    : ''}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Middle + right column — recent sessions + groups */}
        <div className="lg:col-span-2 space-y-5">
          {/* Recent Service Sessions */}
          <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-emerald-500" />
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                  Recent Services
                </h3>
              </div>
            </div>
            {sessions.length === 0 ? (
              <div className="px-4 py-8 text-center">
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
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="text-sm font-medium text-gray-900 dark:text-white truncate">
                              {s.serviceTitle ||
                                SERVICE_TYPE_LABELS[s.serviceType] ||
                                s.serviceType}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                            <Calendar className="w-3 h-3" />
                            <span>
                              {new Date(s.serviceDate).toLocaleDateString('en-GB', {
                                weekday: 'short',
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 text-xs tabular-nums shrink-0">
                          <div className="text-right">
                            <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                              {s.totalPresent}
                            </span>
                            <span className="text-gray-400 mx-0.5">/</span>
                            <span className="text-gray-500">{s.total}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <div className="w-12 h-1.5 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${rateBg(rate)}`}
                                style={{ width: `${rate}%` }}
                              />
                            </div>
                            <span
                              className={`text-xs font-semibold w-8 text-right ${rateColor(rate)}`}
                            >
                              {rate}%
                            </span>
                          </div>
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
              <div className="px-4 py-8 text-center">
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
                        className={`inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold rounded uppercase tracking-wider shrink-0 ${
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
                        {g.totalMeetings} mtg
                      </span>
                      {g.totalMeetings > 0 ? (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <div className="w-12 h-1.5 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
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
                        <span className="text-[11px] text-gray-300 dark:text-gray-600 shrink-0">
                          No data
                        </span>
                      )}
                    </div>
                  ))}
              </div>
            )}
          </div>

          {/* Public link + by-type breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Attendance by Service Type */}
            {stats && stats.byServiceType.length > 0 && (
              <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-4">
                <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
                  By Service Type
                </h4>
                <div className="space-y-2">
                  {stats.byServiceType
                    .sort((a, b) => b.count - a.count)
                    .slice(0, 5)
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
                            <span className="text-gray-500 tabular-nums ml-2">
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
              </div>
            )}

            {/* Public attendance link card */}
            <div className="rounded-xl bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 border border-indigo-100 dark:border-indigo-800/40 p-4 flex flex-col justify-between">
              <div>
                <h4 className="text-sm font-semibold text-indigo-900 dark:text-indigo-300 mb-1">
                  Public Attendance Link
                </h4>
                <p className="text-xs text-indigo-700/70 dark:text-indigo-400/70 mb-4">
                  Share with unit leaders and district pastors to mark attendance from their devices.
                </p>
              </div>
              <a
                href={`${window.location.origin}/meeting-attendance`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open public link
                <ChevronRight className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
