import { useState, useEffect, useMemo } from 'react'
import {
  Loader2,
  Check,
  Users,
  Search,
  TrendingUp,
  History,
  ClipboardCheck,
  Calendar,
  ChevronDown,
  AlertCircle,
  Clock,
  X,
  FileText,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  serviceAttendanceService,
  SERVICE_TYPE_LABELS,
  ApplicableSchedule,
} from '@/services/service-attendance'
import { GroupMemberWithRating } from '@/services/workforce-rating'
import { showToast } from '@/utils/toast'

interface Props {
  groupId: string
  groupName: string
  groupType: string
  members: GroupMemberWithRating[]
}

type View = 'record' | 'history'

interface MeetingRecord {
  date: string
  serviceType?: string
  present: number
  absent: number
  total: number
  rate: number
}

const DAYS = [
  { value: 'sunday', label: 'Sunday' },
  { value: 'monday', label: 'Monday' },
  { value: 'tuesday', label: 'Tuesday' },
  { value: 'wednesday', label: 'Wednesday' },
  { value: 'thursday', label: 'Thursday' },
  { value: 'friday', label: 'Friday' },
  { value: 'saturday', label: 'Saturday' },
]

const FREQUENCIES = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'biweekly', label: 'Biweekly' },
  { value: 'monthly_first', label: '1st of month' },
  { value: 'monthly_second', label: '2nd of month' },
  { value: 'monthly_third', label: '3rd of month' },
  { value: 'monthly_fourth', label: '4th of month' },
  { value: 'monthly_last', label: 'Last of month' },
]

const rc = (r: number) =>
  r >= 70 ? { t: 'text-emerald-600 dark:text-emerald-400', b: 'bg-emerald-500', p: 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' }
  : r >= 50 ? { t: 'text-amber-600 dark:text-amber-400', b: 'bg-amber-500', p: 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300' }
  : { t: 'text-red-600 dark:text-red-400', b: 'bg-red-500', p: 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300' }

const fmtNice = (s: string) => {
  const d = new Date(s)
  const now = new Date()
  const isToday = d.toDateString() === now.toDateString()
  const day = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
  return isToday ? `Today, ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : day
}
const fmtFull = (s: string) => new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const fmtShort = (s: string) => new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

const serviceLabel = (st?: string) => {
  if (!st) return 'Meeting'
  if (st === 'unit_meeting' || st === 'district_meeting') return 'Group Meeting'
  return SERVICE_TYPE_LABELS[st] || st.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

const DEFAULT_GROUP_SERVICE_TYPE = {
  district: 'district_meeting',
  unit: 'unit_meeting',
} as Record<string, string>

const dismissKey = (groupId: string) => `attendance_schedule_dismissed_${groupId}`

function getDismissed(groupId: string): boolean {
  try { return localStorage.getItem(dismissKey(groupId)) === '1' } catch { return false }
}
function setDismissed(groupId: string) {
  try { localStorage.setItem(dismissKey(groupId), '1') } catch {}
}

const DAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

function dateMatchesSchedule(dateStr: string, schedule: ApplicableSchedule): boolean {
  const d = new Date(dateStr + 'T00:00:00')
  if (DAY_NAMES[d.getDay()] !== schedule.dayOfWeek) return false
  const freq = schedule.frequency
  if (freq === 'weekly') return true
  if (freq === 'biweekly') return true // can't determine which week without a reference; allow it
  const dayOfMonth = d.getDate()
  const weekNum = Math.ceil(dayOfMonth / 7)
  if (freq === 'monthly_first') return weekNum === 1
  if (freq === 'monthly_second') return weekNum === 2
  if (freq === 'monthly_third') return weekNum === 3
  if (freq === 'monthly_fourth') return weekNum === 4
  if (freq === 'monthly_last') {
    const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
    return dayOfMonth > lastDay - 7
  }
  return true
}

function getWindowHours(schedules: ApplicableSchedule[]): number {
  if (schedules.length === 0) return 48
  return Math.max(...schedules.map(s => s.attendanceWindowHours ?? 48))
}

function findMostRecentMeetingDate(schedules: ApplicableSchedule[]): string | null {
  if (schedules.length === 0) return null
  const maxDays = Math.ceil(getWindowHours(schedules) / 24)
  const now = new Date()
  for (let offset = 0; offset <= maxDays; offset++) {
    const d = new Date(now)
    d.setDate(d.getDate() - offset)
    const str = d.toISOString().split('T')[0]
    if (schedules.some(s => dateMatchesSchedule(str, s))) return str
  }
  return null
}

function findNextMeetingDate(schedules: ApplicableSchedule[]): string | null {
  if (schedules.length === 0) return null
  const now = new Date()
  for (let offset = 1; offset <= 7; offset++) {
    const d = new Date(now)
    d.setDate(d.getDate() + offset)
    const str = d.toISOString().split('T')[0]
    if (schedules.some(s => dateMatchesSchedule(str, s))) return str
  }
  return null
}

export default function UnitAttendance({ groupId, groupName, groupType, members }: Props) {
  const [view, setView] = useState<View>('record')
  const [presentIds, setPresentIds] = useState<Set<string>>(new Set())
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [result, setResult] = useState<{ present: number; absent: number; skipped: number } | null>(null)
  const [search, setSearch] = useState('')
  const [history, setHistory] = useState<MeetingRecord[]>([])
  const [histLoading, setHistLoading] = useState(false)
  const [schedules, setSchedules] = useState<ApplicableSchedule[]>([])
  const [schedulesLoaded, setSchedulesLoaded] = useState(false)
  const [selectedServiceType, setSelectedServiceType] = useState<string>('')
  const [showServicePicker, setShowServicePicker] = useState(false)


  const [meetingDate, setMeetingDate] = useState('')

  // Schedule setup state
  const [setupDismissed, setSetupDismissed] = useState(() => getDismissed(groupId))
  const [showSetupForm, setShowSetupForm] = useState(false)
  const [setupDay, setSetupDay] = useState('saturday')
  const [setupTime, setSetupTime] = useState('10:00')
  const [setupFrequency, setSetupFrequency] = useState('weekly')
  const [proposing, setProposing] = useState(false)
  const [generatingReport, setGeneratingReport] = useState(false)
  const [reportMonth, setReportMonth] = useState(() => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  })

  const today = new Date().toISOString().split('T')[0]

  const hasGroupSchedule = useMemo(
    () => schedules.some(s => s.scope === 'group'),
    [schedules],
  )

  const showScheduleBanner = schedulesLoaded && !hasGroupSchedule && !setupDismissed

  const fetchHistory = () => {
    setHistLoading(true)
    serviceAttendanceService.getGroupMeetingHistory(groupId, 20)
      .then(setHistory).catch(() => {}).finally(() => setHistLoading(false))
  }

  useEffect(() => {
    fetchHistory()
    setSchedulesLoaded(false)
    setSetupDismissed(getDismissed(groupId))
    serviceAttendanceService.getApplicableSchedules(groupId)
      .then(s => {
        setSchedules(s)
        setSchedulesLoaded(true)
        if (!selectedServiceType) {
          const defaultType = DEFAULT_GROUP_SERVICE_TYPE[groupType] || 'unit_meeting'
          setSelectedServiceType(defaultType)
        }
        const recent = findMostRecentMeetingDate(s)
        setMeetingDate(recent || today)
        if (s.length > 0 && !recent) {
          setView('history')
        }
      })
      .catch(() => { setSchedulesLoaded(true); setMeetingDate(today) })
  }, [groupId])

  const serviceOptions = useMemo(() => {
    const opts: { value: string; label: string }[] = []
    const seen = new Set<string>()

    for (const s of schedules) {
      const key = s.name.toLowerCase().replace(/\s+/g, '_')
      if (!seen.has(s.name)) {
        seen.add(s.name)
        opts.push({ value: key, label: s.name })
      }
    }

    const defaultType = DEFAULT_GROUP_SERVICE_TYPE[groupType] || 'unit_meeting'
    const defaultLabel = 'Group Meeting'
    if (!opts.some(o => o.value === defaultType)) {
      opts.unshift({ value: defaultType, label: defaultLabel })
    }

    return opts
  }, [schedules, groupType])

  const todayIsScheduledDay = useMemo(() => {
    if (schedules.length === 0) return true
    return schedules.some(s => dateMatchesSchedule(today, s))
  }, [schedules, today])

  const isScheduledDay = useMemo(() => {
    if (schedules.length === 0) return true
    if (!meetingDate) return true
    return schedules.some(s => dateMatchesSchedule(meetingDate, s))
  }, [schedules, meetingDate])

  const isWithinWindow = useMemo(() => {
    if (!meetingDate) return true
    const windowHrs = getWindowHours(schedules)
    const meeting = new Date(meetingDate + 'T23:59:59')
    const now = new Date()
    const diffMs = now.getTime() - meeting.getTime()
    return diffMs <= windowHrs * 60 * 60 * 1000
  }, [meetingDate, schedules])

  const hasRecentMeeting = useMemo(() => {
    if (schedules.length === 0) return false
    return findMostRecentMeetingDate(schedules) !== null
  }, [schedules])

  const nextMeetingLabel = useMemo(() => {
    const next = findNextMeetingDate(schedules)
    return next ? fmtNice(next) : null
  }, [schedules])

  const filtered = useMemo(() => {
    if (!search) return members
    const q = search.toLowerCase()
    return members.filter(m => m.firstName.toLowerCase().includes(q) || m.lastName.toLowerCase().includes(q))
  }, [members, search])

  const toggle = (id: string) => setPresentIds(prev => {
    const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next
  })

  const handleSubmit = async () => {
    if (presentIds.size === 0) { showToast.error('Select at least one member'); return }
    setSubmitting(true)
    try {
      const res = await serviceAttendanceService.recordGroupMeeting({
        groupId,
        meetingDate: meetingDate || today,
        presentMemberIds: Array.from(presentIds),
        serviceType: selectedServiceType || undefined,
      })
      setResult(res); setSubmitted(true); fetchHistory()
      if (res.skipped > 0 && res.present === 0 && res.absent === 0) {
        showToast.warning('Attendance already recorded for this meeting')
      } else {
        showToast.success(`${res.present} present, ${res.absent} absent${res.skipped > 0 ? ` (${res.skipped} already recorded)` : ''}`)
      }
    } catch (err: any) {
      showToast.error(err?.response?.data?.message || 'Failed to record attendance')
    } finally { setSubmitting(false) }
  }

  const handleProposeSchedule = async () => {
    setProposing(true)
    try {
      const name = 'Group Meeting'
      await serviceAttendanceService.proposeSchedule({
        groupId,
        name,
        dayOfWeek: setupDay,
        time: setupTime,
        frequency: setupFrequency,
      })
      showToast.success('Meeting schedule proposed — awaiting admin approval')
      setShowSetupForm(false)
      const updated = await serviceAttendanceService.getApplicableSchedules(groupId)
      setSchedules(updated)
    } catch (err: any) {
      showToast.error(err?.response?.data?.message || 'Failed to propose schedule')
    } finally { setProposing(false) }
  }

  const handleDismissSchedule = () => {
    setDismissed(groupId)
    setSetupDismissed(true)
    setShowSetupForm(false)
  }

  const handleGenerateReport = async () => {
    setGeneratingReport(true)
    try {
      const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable'),
      ])

      const [year, month] = reportMonth.split('-').map(Number)
      const monthName = new Date(year, month - 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

      const monthMeetings = history.filter(h => {
        const d = new Date(h.date)
        return d.getFullYear() === year && d.getMonth() + 1 === month
      })

      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
      const pw = doc.internal.pageSize.getWidth()

      doc.setFontSize(16)
      doc.setFont('helvetica', 'bold')
      doc.text(`${groupName} — Attendance Report`, pw / 2, 20, { align: 'center' })
      doc.setFontSize(11)
      doc.setFont('helvetica', 'normal')
      doc.text(monthName, pw / 2, 28, { align: 'center' })

      const totalMeetings = monthMeetings.length
      const avgAttendance = totalMeetings > 0 ? Math.round(monthMeetings.reduce((s, m) => s + m.rate, 0) / totalMeetings) : 0
      const totalPresent = monthMeetings.reduce((s, m) => s + m.present, 0)
      const totalAbsent = monthMeetings.reduce((s, m) => s + m.absent, 0)

      doc.setFontSize(10)
      doc.text(`Total meetings: ${totalMeetings}`, 14, 40)
      doc.text(`Average attendance: ${avgAttendance}%`, 14, 46)
      doc.text(`Total present: ${totalPresent}`, 14, 52)
      doc.text(`Total absent: ${totalAbsent}`, 14, 58)
      doc.text(`Members: ${members.length}`, pw - 14, 40, { align: 'right' })

      if (monthMeetings.length > 0) {
        autoTable(doc, {
          startY: 66,
          head: [['Date', 'Type', 'Present', 'Absent', 'Total', 'Rate']],
          body: monthMeetings.map(m => [
            fmtFull(m.date),
            serviceLabel(m.serviceType),
            String(m.present),
            String(m.absent),
            String(m.total),
            `${m.rate}%`,
          ]),
          headStyles: { fillColor: [59, 130, 246], fontSize: 9 },
          bodyStyles: { fontSize: 9 },
          alternateRowStyles: { fillColor: [245, 247, 250] },
        })
      } else {
        doc.setFontSize(11)
        doc.text('No meetings recorded for this month.', pw / 2, 70, { align: 'center' })
      }

      doc.save(`${groupName.replace(/\s+/g, '-').toLowerCase()}-attendance-${reportMonth}.pdf`)
      showToast.success('Report downloaded')
    } catch {
      showToast.error('Failed to generate report')
    } finally {
      setGeneratingReport(false)
    }
  }

  const avgRate = history.length > 0 ? Math.round(history.reduce((s, h) => s + h.rate, 0) / history.length) : null

  if (members.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500 dark:text-gray-400">
        <Users className="w-10 h-10 mx-auto mb-2 opacity-40" />
        <p className="text-sm">No members in this group</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {/* Schedule setup banner */}
      <AnimatePresence>
        {showScheduleBanner && !showSetupForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="flex items-start gap-3 px-3.5 py-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40 rounded-xl">
              <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-medium text-amber-800 dark:text-amber-200">
                  No group meeting schedule set
                </p>
                <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5">
                  Set up a recurring meeting so attendance is tracked against your schedule.
                </p>
                <div className="flex items-center gap-3 mt-2.5">
                  <button
                    onClick={() => setShowSetupForm(true)}
                    className="text-[12px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-800/40 hover:bg-amber-200 dark:hover:bg-amber-800/60 px-3 py-1.5 rounded-lg transition"
                  >
                    Set up meeting
                  </button>
                  <button
                    onClick={handleDismissSchedule}
                    className="text-[12px] font-medium text-amber-500 dark:text-amber-500 hover:text-amber-700 dark:hover:text-amber-300 transition"
                  >
                    Not applicable
                  </button>
                </div>
              </div>
              <button
                onClick={handleDismissSchedule}
                className="p-0.5 text-amber-400 hover:text-amber-600 dark:hover:text-amber-200 transition flex-shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Schedule setup form */}
      <AnimatePresence>
        {showSetupForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-500" />
                  <span className="text-[13px] font-semibold text-gray-900 dark:text-white">
                    Set up Group Meeting
                  </span>
                </div>
                <button
                  onClick={() => setShowSetupForm(false)}
                  className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Day */}
              <div>
                <label className="text-[11px] font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5 block">
                  Day
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS.map(d => (
                    <button
                      key={d.value}
                      onClick={() => setSetupDay(d.value)}
                      className={`px-2.5 py-1.5 text-[12px] font-medium rounded-lg transition ${
                        setupDay === d.value
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                      }`}
                    >
                      {d.label.slice(0, 3)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Time + Frequency row */}
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="text-[11px] font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5 block">
                    Time
                  </label>
                  <input
                    type="time"
                    value={setupTime}
                    onChange={e => setSetupTime(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-[13px] text-gray-900 dark:text-white focus:ring-1 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div className="flex-1">
                  <label className="text-[11px] font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5 block">
                    Frequency
                  </label>
                  <select
                    value={setupFrequency}
                    onChange={e => setSetupFrequency(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-[13px] text-gray-900 dark:text-white focus:ring-1 focus:ring-blue-500 focus:border-transparent"
                  >
                    {FREQUENCIES.map(f => (
                      <option key={f.value} value={f.value}>{f.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={handleProposeSchedule}
                  disabled={proposing}
                  className="flex-1 flex items-center justify-center gap-2 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg font-medium text-[13px] transition"
                >
                  {proposing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Propose schedule
                </button>
                <button
                  onClick={handleDismissSchedule}
                  className="px-4 py-2 text-[13px] font-medium text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition"
                >
                  Skip
                </button>
              </div>

              <p className="text-[11px] text-gray-400 dark:text-gray-500">
                Your schedule will be sent to an admin for approval.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header card */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
        {/* Stats — only show when there's data */}
        {history.length > 0 && (
          <div className="flex items-center gap-5 px-4 pt-3 pb-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-gray-900 dark:text-white">{history.length}</span>
              <span className="text-[11px] text-gray-400">meetings</span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className={`text-lg font-bold ${rc(avgRate!).t}`}>{avgRate}%</span>
              <span className="text-[11px] text-gray-400">avg</span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[11px] text-gray-400">last</span>
              <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">{fmtShort(history[0].date)}</span>
            </div>
          </div>
        )}
        {/* Toggle */}
        <div className={`flex gap-1 p-1 mx-2 ${history.length > 0 ? 'mb-2' : 'my-2'} bg-gray-100 dark:bg-gray-900/40 rounded-lg`}>
          {([
            { k: 'record' as View, l: 'Record', i: ClipboardCheck },
            { k: 'history' as View, l: 'History', i: History },
          ]).map(t => (
            <button
              key={t.k}
              onClick={() => setView(t.k)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition ${
                view === t.k
                  ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-500 dark:text-gray-400'
              }`}
            >
              <t.i className="w-3.5 h-3.5" />
              {t.l}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <AnimatePresence mode="wait">
        {view === 'record' ? (
          <motion.div key="r" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.1 }}>
            {submitted && result ? (
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-5 text-center">
                <div className={`w-11 h-11 rounded-full flex items-center justify-center mx-auto mb-3 ${
                  result.skipped > 0 && result.present === 0 && result.absent === 0
                    ? 'bg-amber-100 dark:bg-amber-900/40'
                    : 'bg-emerald-100 dark:bg-emerald-900/40'
                }`}>
                  {result.skipped > 0 && result.present === 0 && result.absent === 0
                    ? <AlertCircle className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                    : <Check className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />}
                </div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                  {result.skipped > 0 && result.present === 0 && result.absent === 0
                    ? 'Already Recorded'
                    : 'Attendance Recorded'}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {serviceLabel(selectedServiceType)} &middot; {groupName} &middot; {fmtNice(meetingDate || today)}
                </p>
                <div className="flex items-center justify-center gap-5 mt-3.5">
                  <span className="text-emerald-600 dark:text-emerald-400 text-lg font-bold">{result.present} <span className="text-[10px] font-medium text-gray-400">present</span></span>
                  <span className="text-red-500 text-lg font-bold">{result.absent} <span className="text-[10px] font-medium text-gray-400">absent</span></span>
                </div>
                {result.skipped > 0 && (
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-2">
                    {result.skipped} member{result.skipped !== 1 ? 's' : ''} already recorded — skipped
                  </p>
                )}
                <button
                  onClick={() => { setSubmitted(false); setResult(null); setPresentIds(new Set()) }}
                  className="mt-4 text-xs text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Record another
                </button>
              </div>
            ) : schedulesLoaded && schedules.length === 0 ? (
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-5 text-center">
                <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center mx-auto mb-3">
                  <Calendar className="w-5 h-5 text-gray-400" />
                </div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">No meeting schedule set</p>
                <p className="text-xs text-gray-400 mt-1">
                  Set up a recurring meeting schedule to start recording attendance.
                </p>
              </div>
            ) : schedulesLoaded && schedules.length > 0 && !todayIsScheduledDay && !hasRecentMeeting ? (
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-5 text-center">
                <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center mx-auto mb-3">
                  <Calendar className="w-5 h-5 text-gray-400" />
                </div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">No meeting in recording window</p>
                {nextMeetingLabel && (
                  <p className="text-xs text-gray-400 mt-1">
                    Next meeting: <span className="font-medium text-gray-600 dark:text-gray-300">{nextMeetingLabel}</span>
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {/* Past meeting notice */}
                {meetingDate && meetingDate !== today && (
                  <div className="flex items-center gap-2 px-3 py-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                    <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                    <p className="text-xs text-amber-700 dark:text-amber-300">
                      Recording attendance for <span className="font-semibold">{fmtNice(meetingDate)}</span>
                    </p>
                  </div>
                )}

                {/* Service type selector */}
                <div className="relative">
                  <button
                    onClick={() => setShowServicePicker(!showServicePicker)}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-left transition hover:border-gray-300 dark:hover:border-gray-600"
                  >
                    <Calendar className="w-4 h-4 text-blue-500 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <span className="text-[13px] font-medium text-gray-900 dark:text-white">
                        {serviceLabel(selectedServiceType)}
                      </span>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${showServicePicker ? 'rotate-180' : ''}`} />
                  </button>
                  <AnimatePresence>
                    {showServicePicker && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.12 }}
                        className="absolute z-20 left-0 right-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-lg overflow-hidden"
                      >
                        {serviceOptions.map(opt => (
                          <button
                            key={opt.value}
                            onClick={() => { setSelectedServiceType(opt.value); setShowServicePicker(false) }}
                            className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] transition ${
                              selectedServiceType === opt.value
                                ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 font-medium'
                                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50'
                            }`}
                          >
                            {selectedServiceType === opt.value && <Check className="w-3.5 h-3.5 flex-shrink-0" />}
                            <span className={selectedServiceType === opt.value ? '' : 'ml-6'}>{opt.label}</span>
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Date picker + toolbar */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 px-0.5">
                    <label className="relative flex items-center gap-1.5 cursor-pointer">
                      <Calendar className="w-3.5 h-3.5 text-blue-500" />
                      <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                        {meetingDate ? fmtNice(meetingDate) : fmtNice(today)}
                      </span>
                      <input
                        type="date"
                        value={meetingDate || today}
                        max={today}
                        onChange={e => setMeetingDate(e.target.value)}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                    </label>
                    <span className="text-[11px] text-gray-400">&middot;</span>
                    <span className={`text-xs font-bold ${presentIds.size > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-900 dark:text-white'}`}>
                      {presentIds.size}<span className="font-normal text-gray-400">/{members.length}</span>
                    </span>
                    <div className="flex-1" />
                    <button onClick={() => setPresentIds(new Set(members.map(m => m._id)))} className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 hover:underline">
                      All
                    </button>
                    <button onClick={() => setPresentIds(new Set())} className="text-[11px] font-medium text-gray-400 hover:underline">
                      Clear
                    </button>
                  </div>
                  {!isScheduledDay && schedules.length > 0 && (
                    <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800/40 rounded-lg">
                      <AlertCircle className="w-3 h-3 text-red-500 flex-shrink-0" />
                      <span className="text-[11px] text-red-600 dark:text-red-400">
                        No meeting scheduled for this date. Pick a date that matches your meeting schedule.
                      </span>
                    </div>
                  )}
                  {isScheduledDay && !isWithinWindow && (
                    <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800/40 rounded-lg">
                      <AlertCircle className="w-3 h-3 text-red-500 flex-shrink-0" />
                      <span className="text-[11px] text-red-600 dark:text-red-400">
                        Recording window closed. Attendance must be submitted within {getWindowHours(schedules)} hours of the meeting.
                      </span>
                    </div>
                  )}
                </div>

                {/* Search (only for larger groups) */}
                {members.length > 8 && (
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                    <input
                      type="text" placeholder="Search members..." value={search}
                      onChange={e => setSearch(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-xs focus:ring-1 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                )}

                {/* Member list */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
                  {filtered.map((m, i) => {
                    const on = presentIds.has(m._id)
                    return (
                      <button
                        key={m._id}
                        onClick={() => toggle(m._id)}
                        className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-left transition-colors ${
                          i > 0 ? 'border-t border-gray-100 dark:border-gray-700/50' : ''
                        } ${on ? 'bg-emerald-50/70 dark:bg-emerald-950/20' : 'hover:bg-gray-50 dark:hover:bg-gray-800/80'}`}
                      >
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-[10px] font-semibold transition-colors ${
                          on
                            ? 'bg-emerald-500 text-white'
                            : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
                        }`}>
                          {on ? <Check className="w-3.5 h-3.5" /> : `${m.firstName[0]}${m.lastName[0]}`}
                        </div>
                        <span className={`text-[13px] truncate flex-1 ${
                          on ? 'font-medium text-gray-900 dark:text-white' : 'text-gray-700 dark:text-gray-300'
                        }`}>
                          {m.firstName} {m.lastName}
                        </span>
                        {!m.isActive && (
                          <span className="text-[9px] font-semibold uppercase tracking-wide text-red-500 bg-red-50 dark:bg-red-900/30 dark:text-red-400 px-1.5 py-0.5 rounded">
                            Inactive
                          </span>
                        )}
                      </button>
                    )
                  })}
                  {filtered.length === 0 && (
                    <div className="py-6 text-center text-xs text-gray-400">No members match</div>
                  )}
                </div>

                {/* Submit */}
                <button
                  onClick={handleSubmit}
                  disabled={submitting || presentIds.size === 0 || (schedules.length > 0 && !isScheduledDay) || !isWithinWindow}
                  className="w-full flex items-center justify-center gap-2 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 dark:disabled:bg-gray-700 disabled:text-gray-400 disabled:cursor-not-allowed text-white rounded-xl font-medium text-sm transition"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Submit Attendance
                </button>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div key="h" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.1 }}>
            {histLoading ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
              </div>
            ) : history.length === 0 ? (
              <div className="text-center py-10 text-gray-500 dark:text-gray-400">
                <History className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">No meetings recorded yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {/* Monthly report */}
                <div className="flex items-center gap-2 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 px-3.5 py-2.5">
                  <FileText className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                  <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Report</span>
                  <input
                    type="month"
                    value={reportMonth}
                    onChange={e => setReportMonth(e.target.value)}
                    className="ml-auto text-xs bg-transparent text-gray-700 dark:text-gray-300 cursor-pointer border-none p-0 focus:ring-0"
                  />
                  <button
                    onClick={handleGenerateReport}
                    disabled={generatingReport}
                    className="flex items-center gap-1.5 px-2.5 py-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg text-[11px] font-medium transition"
                  >
                    {generatingReport ? <Loader2 className="w-3 h-3 animate-spin" /> : <FileText className="w-3 h-3" />}
                    Download
                  </button>
                </div>

                {/* Sparkline */}
                {history.length >= 3 && (() => {
                  const trend = history.slice(0, 12).reverse()
                  return (
                    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 px-3.5 py-2.5">
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-1.5">
                          <TrendingUp className="w-3 h-3 text-gray-400" />
                          <span className="text-[10px] font-medium text-gray-400 uppercase tracking-wider">Trend</span>
                        </div>
                        <span className="text-[10px] text-gray-400">last {trend.length}</span>
                      </div>
                      <div className="flex items-end gap-[3px] h-9">
                        {trend.map((h, i) => (
                          <motion.div
                            key={i}
                            initial={{ height: 0 }}
                            animate={{ height: `${Math.max(h.rate, 8)}%` }}
                            transition={{ delay: i * 0.02, duration: 0.2 }}
                            className={`flex-1 rounded-sm ${rc(h.rate).b}`}
                            style={{ minHeight: '3px', opacity: 0.8 }}
                          />
                        ))}
                      </div>
                    </div>
                  )
                })()}

                {/* Rows */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
                  {history.map((h, i) => (
                    <div key={i} className={`flex items-center gap-3 px-3.5 py-2.5 ${
                      i > 0 ? 'border-t border-gray-100 dark:border-gray-700/50' : ''
                    }`}>
                      <span className={`text-[11px] font-bold tabular-nums w-10 text-center py-0.5 rounded-full ${rc(h.rate).p}`}>
                        {h.rate}%
                      </span>
                      <div className="flex-1 min-w-0">
                        <span className="text-[13px] font-medium text-gray-900 dark:text-white block truncate">
                          {fmtFull(h.date)}
                        </span>
                        {h.serviceType && (
                          <span className="text-[11px] text-gray-400 dark:text-gray-500">
                            {serviceLabel(h.serviceType)}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-gray-400 tabular-nums flex-shrink-0">
                        {h.present}/{h.total}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
