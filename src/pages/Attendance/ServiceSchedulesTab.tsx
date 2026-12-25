import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus,
  Pencil,
  Trash2,
  Clock,
  Globe,
  MapPin,
  Users,
  X,
  Calendar,
  ToggleLeft,
  ToggleRight,
  CheckCircle2,
  XCircle,
  AlertCircle,
  User,
  Loader2,
  Repeat,
  Timer,
} from 'lucide-react'
import { serviceAttendanceService, ServiceScheduleItem } from '@/services/service-attendance'
import { showToast } from '@/utils/toast'
import { useAuth } from '@/contexts/AuthContext-unified'

const DAYS = [
  { value: 'sunday', label: 'Sun', full: 'Sunday' },
  { value: 'monday', label: 'Mon', full: 'Monday' },
  { value: 'tuesday', label: 'Tue', full: 'Tuesday' },
  { value: 'wednesday', label: 'Wed', full: 'Wednesday' },
  { value: 'thursday', label: 'Thu', full: 'Thursday' },
  { value: 'friday', label: 'Fri', full: 'Friday' },
  { value: 'saturday', label: 'Sat', full: 'Saturday' },
]

const FREQUENCIES = [
  { value: 'weekly', label: 'Every week' },
  { value: 'biweekly', label: 'Every 2 weeks' },
  { value: 'monthly_first', label: '1st week of month' },
  { value: 'monthly_second', label: '2nd week of month' },
  { value: 'monthly_third', label: '3rd week of month' },
  { value: 'monthly_fourth', label: '4th week of month' },
  { value: 'monthly_last', label: 'Last week of month' },
]

const SCOPES = [
  { value: 'global', label: 'All campuses', desc: 'Every group across all campuses', icon: Globe, color: 'blue' },
  { value: 'branch', label: 'One campus', desc: 'All groups within a campus', icon: MapPin, color: 'amber' },
  { value: 'group', label: 'One group', desc: 'A specific unit or district', icon: Users, color: 'purple' },
] as const

const SCOPE_COLORS: Record<string, { ring: string; bg: string; text: string; icon: string; dot: string }> = {
  global: { ring: 'ring-blue-500/20', bg: 'bg-blue-50 dark:bg-blue-900/20', text: 'text-blue-700 dark:text-blue-300', icon: 'text-blue-500', dot: 'bg-blue-500' },
  branch: { ring: 'ring-amber-500/20', bg: 'bg-amber-50 dark:bg-amber-900/20', text: 'text-amber-700 dark:text-amber-300', icon: 'text-amber-500', dot: 'bg-amber-500' },
  group: { ring: 'ring-purple-500/20', bg: 'bg-purple-50 dark:bg-purple-900/20', text: 'text-purple-700 dark:text-purple-300', icon: 'text-purple-500', dot: 'bg-purple-500' },
}

const STATUS_CFG: Record<string, { bg: string; text: string; label: string; icon: typeof CheckCircle2 }> = {
  approved: { bg: 'bg-emerald-50 dark:bg-emerald-900/20', text: 'text-emerald-700 dark:text-emerald-300', label: 'Active', icon: CheckCircle2 },
  pending: { bg: 'bg-amber-50 dark:bg-amber-900/20', text: 'text-amber-700 dark:text-amber-300', label: 'Pending approval', icon: AlertCircle },
  rejected: { bg: 'bg-red-50 dark:bg-red-900/20', text: 'text-red-700 dark:text-red-300', label: 'Rejected', icon: XCircle },
}

interface BranchOption { _id: string; name: string }
interface GroupOption { _id: string; name: string; type: string }

export default function ServiceSchedulesTab() {
  const { isAdmin, member } = useAuth()

  const [schedules, setSchedules] = useState<ServiceScheduleItem[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [branches, setBranches] = useState<BranchOption[]>([])
  const [groups, setGroups] = useState<GroupOption[]>([])
  const [submitting, setSubmitting] = useState(false)

  const [myGroups, setMyGroups] = useState<GroupOption[]>([])
  const isLeader = !isAdmin && myGroups.length > 0

  const [form, setForm] = useState({
    name: '',
    scope: 'global',
    branch: '',
    group: '',
    dayOfWeek: 'sunday',
    time: '09:00',
    frequency: 'weekly',
    attendanceWindowHours: 48,
  })

  useEffect(() => {
    if (isAdmin) {
      loadSchedules()
      loadBranchesAndGroups()
    } else {
      loadLeaderData()
    }
  }, [isAdmin])

  const loadSchedules = async () => {
    try {
      const data = await serviceAttendanceService.getAllSchedules()
      setSchedules(data)
    } catch {
      showToast.error('Failed to load service schedules')
    } finally {
      setLoading(false)
    }
  }

  const loadLeaderData = async () => {
    try {
      const [groups, schedules] = await Promise.all([
        serviceAttendanceService.getMyGroups(),
        serviceAttendanceService.getMySchedules(),
      ])
      setMyGroups(groups)
      setSchedules(schedules)
    } catch {
      showToast.error('Failed to load your schedules')
    } finally {
      setLoading(false)
    }
  }

  const loadBranchesAndGroups = async () => {
    const { apiService } = await import('@/services/api')
    try {
      const branchRes = await apiService.get<any>('/branches')
      const arr = (branchRes as any)?.data
      setBranches(Array.isArray(arr) ? arr : [])
    } catch {}
    try {
      const [dRes, uRes] = await Promise.all([
        apiService.get<any>('/groups', { params: { limit: 200, type: 'district' } }),
        apiService.get<any>('/groups', { params: { limit: 200, type: 'unit' } }),
      ])
      const dArr = (dRes as any)?.data?.data || (dRes as any)?.data || []
      const uArr = (uRes as any)?.data?.data || (uRes as any)?.data || []
      setGroups([...(Array.isArray(dArr) ? dArr : []), ...(Array.isArray(uArr) ? uArr : [])])
    } catch {}
  }

  const resetForm = () => {
    setForm({
      name: '',
      scope: isLeader ? 'group' : 'global',
      branch: '',
      group: isLeader && myGroups.length === 1 ? myGroups[0]._id : '',
      dayOfWeek: 'sunday',
      time: '09:00',
      frequency: 'weekly',
      attendanceWindowHours: 48,
    })
    setEditingId(null)
    setShowForm(false)
  }

  const openEdit = (s: ServiceScheduleItem) => {
    setForm({
      name: s.name,
      scope: s.scope,
      branch: s.branch?._id || '',
      group: s.group?._id || '',
      dayOfWeek: s.dayOfWeek,
      time: s.time,
      frequency: s.frequency,
      attendanceWindowHours: s.attendanceWindowHours,
    })
    setEditingId(s._id)
    setShowForm(true)
  }

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) return
    setSubmitting(true)
    try {
      const payload: any = {
        name: form.name.trim(),
        scope: form.scope,
        dayOfWeek: form.dayOfWeek,
        time: form.time,
        frequency: form.frequency,
        attendanceWindowHours: form.attendanceWindowHours,
      }
      if (form.scope === 'branch' && form.branch) payload.branch = form.branch
      if (form.scope === 'group' && form.group) payload.group = form.group

      if (editingId) {
        await serviceAttendanceService.updateSchedule(editingId, payload)
        showToast.success('Schedule updated')
      } else {
        await serviceAttendanceService.createSchedule(payload)
        showToast.success('Schedule created')
      }
      resetForm()
      loadSchedules()
    } catch (err: any) {
      showToast.error(err?.response?.data?.message || 'Failed to save schedule')
    } finally {
      setSubmitting(false)
    }
  }

  const handleLeaderSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.group) return
    setSubmitting(true)
    try {
      if (editingId) {
        await serviceAttendanceService.leaderUpdateSchedule(editingId, {
          name: form.name.trim(),
          dayOfWeek: form.dayOfWeek,
          time: form.time,
          frequency: form.frequency,
          attendanceWindowHours: form.attendanceWindowHours,
        })
        showToast.success('Schedule updated — changes to day or time require admin re-approval')
      } else {
        await serviceAttendanceService.proposeSchedule({
          groupId: form.group,
          name: form.name.trim(),
          dayOfWeek: form.dayOfWeek,
          time: form.time,
          frequency: form.frequency,
          attendanceWindowHours: form.attendanceWindowHours,
        })
        showToast.success('Schedule proposed — awaiting admin approval')
      }
      resetForm()
      loadLeaderData()
    } catch (err: any) {
      showToast.error(err?.response?.data?.message || 'Failed to save schedule')
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggle = async (s: ServiceScheduleItem) => {
    try {
      await serviceAttendanceService.updateSchedule(s._id, { isActive: !s.isActive })
      setSchedules(prev => prev.map(item => item._id === s._id ? { ...item, isActive: !item.isActive } : item))
      showToast.success(s.isActive ? 'Schedule deactivated' : 'Schedule activated')
    } catch {
      showToast.error('Failed to update schedule')
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this schedule?')) return
    try {
      await serviceAttendanceService.deleteSchedule(id)
      setSchedules(prev => prev.filter(s => s._id !== id))
      showToast.success('Schedule deleted')
    } catch {
      showToast.error('Failed to delete schedule')
    }
  }

  const handleApprove = async (id: string) => {
    try {
      await serviceAttendanceService.approveSchedule(id)
      setSchedules(prev => prev.map(s => s._id === id ? { ...s, status: 'approved' } : s))
      showToast.success('Schedule approved')
    } catch {
      showToast.error('Failed to approve schedule')
    }
  }

  const handleReject = async (id: string) => {
    const reason = window.prompt('Reason for rejection (optional):')
    if (reason === null) return
    try {
      await serviceAttendanceService.rejectSchedule(id, reason || undefined)
      setSchedules(prev => prev.map(s => s._id === id ? { ...s, status: 'rejected', rejectionReason: reason || undefined } : s))
      showToast.success('Schedule rejected')
    } catch {
      showToast.error('Failed to reject schedule')
    }
  }

  const freqLabel = (f: string) => FREQUENCIES.find(x => x.value === f)?.label || f
  const dayFull = (d: string) => DAYS.find(x => x.value === d)?.full || d

  const canEditSchedule = (s: ServiceScheduleItem) => {
    if (isAdmin) return true
    return s.proposedBy?._id === member?._id
  }

  const pendingSchedules = schedules.filter(s => (s.status || 'approved') === 'pending')
  const activeSchedules = schedules.filter(s => (s.status || 'approved') !== 'pending')

  const ScopeIcon = ({ scope }: { scope: string }) => {
    const Icon = scope === 'branch' ? MapPin : scope === 'group' ? Users : Globe
    return <Icon className={`w-3.5 h-3.5 ${SCOPE_COLORS[scope]?.icon || 'text-gray-400'}`} />
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-6 h-6 text-blue-500 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            {isLeader ? 'My Meeting Schedules' : 'Meeting Schedules'}
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            {isLeader
              ? 'Propose meeting schedules for your groups. Admin approval is required.'
              : 'Set when meetings happen. Active schedules appear for leaders when marking attendance.'}
          </p>
        </div>
        {!showForm && (
          <button
            onClick={() => {
              if (isLeader) setForm(p => ({ ...p, scope: 'group', group: myGroups.length === 1 ? myGroups[0]._id : '' }))
              setShowForm(true)
            }}
            className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-600/20 transition shrink-0"
          >
            <Plus className="w-4 h-4" />
            {isLeader ? 'Propose' : 'New schedule'}
          </button>
        )}
      </div>

      {/* Form */}
      <AnimatePresence>
        {showForm && (
          <motion.form
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            onSubmit={isLeader ? handleLeaderSubmit : handleAdminSubmit}
            className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 overflow-hidden"
          >
            {/* Form header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-700/60">
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                  {editingId ? 'Edit Schedule' : isLeader ? 'Propose Meeting Schedule' : 'New Schedule'}
                </h3>
                {isLeader && !editingId && (
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5">
                    Requires admin approval before going live
                  </p>
                )}
              </div>
              <button type="button" onClick={resetForm} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:text-gray-300 dark:hover:bg-gray-700 transition">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              {/* Leader group selector */}
              {isLeader && (
                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">Group</label>
                  <select
                    value={form.group}
                    onChange={e => setForm(p => ({ ...p, group: e.target.value }))}
                    required
                    disabled={!!editingId}
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 disabled:opacity-60 transition"
                  >
                    <option value="">Select your group</option>
                    {myGroups.map(g => <option key={g._id} value={g._id}>{g.name} ({g.type})</option>)}
                  </select>
                </div>
              )}

              {/* Schedule name */}
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">Schedule name</label>
                <input
                  value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  placeholder={isLeader ? 'e.g. Weekly Unit Meeting' : 'e.g. Sunday Service, Bible Study'}
                  required
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white placeholder:text-gray-400 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition"
                />
              </div>

              {/* Scope selector — admin only */}
              {!isLeader && (
                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">Who does this apply to?</label>
                  <div className="grid grid-cols-3 gap-2">
                    {SCOPES.map(s => {
                      const active = form.scope === s.value
                      const colors = SCOPE_COLORS[s.value]
                      return (
                        <button
                          key={s.value}
                          type="button"
                          onClick={() => setForm(p => ({ ...p, scope: s.value, branch: '', group: '' }))}
                          className={`relative flex flex-col items-center gap-1.5 px-3 py-3 rounded-xl border-2 text-center transition ${
                            active
                              ? `border-current ${colors.text} ${colors.bg}`
                              : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 text-gray-500 dark:text-gray-400'
                          }`}
                        >
                          <s.icon className={`w-5 h-5 ${active ? '' : 'opacity-50'}`} />
                          <span className="text-xs font-semibold">{s.label}</span>
                          <span className="text-[10px] opacity-70 leading-tight">{s.desc}</span>
                        </button>
                      )
                    })}
                  </div>

                  {/* Branch / group dropdown */}
                  <AnimatePresence>
                    {form.scope === 'branch' && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                        <select
                          value={form.branch}
                          onChange={e => setForm(p => ({ ...p, branch: e.target.value }))}
                          required
                          className="mt-2.5 w-full px-3 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition"
                        >
                          <option value="">Select campus</option>
                          {branches.map(b => <option key={b._id} value={b._id}>{b.name}</option>)}
                        </select>
                      </motion.div>
                    )}
                    {form.scope === 'group' && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                        <select
                          value={form.group}
                          onChange={e => setForm(p => ({ ...p, group: e.target.value }))}
                          required
                          className="mt-2.5 w-full px-3 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition"
                        >
                          <option value="">Select group</option>
                          {groups.map(g => <option key={g._id} value={g._id}>{g.name} ({g.type})</option>)}
                        </select>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Day picker chips */}
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">Day of the week</label>
                <div className="flex gap-1.5">
                  {DAYS.map(d => {
                    const active = form.dayOfWeek === d.value
                    return (
                      <button
                        key={d.value}
                        type="button"
                        onClick={() => setForm(p => ({ ...p, dayOfWeek: d.value }))}
                        className={`flex-1 py-2 text-xs font-semibold rounded-lg transition ${
                          active
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'bg-gray-100 dark:bg-gray-700/60 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                        }`}
                      >
                        {d.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Time + Frequency + Window — inline row */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
                    <Clock className="w-3 h-3 inline mr-1 -mt-0.5" />Time
                  </label>
                  <input
                    type="time"
                    value={form.time}
                    onChange={e => setForm(p => ({ ...p, time: e.target.value }))}
                    required
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
                    <Repeat className="w-3 h-3 inline mr-1 -mt-0.5" />Frequency
                  </label>
                  <select
                    value={form.frequency}
                    onChange={e => setForm(p => ({ ...p, frequency: e.target.value }))}
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition"
                  >
                    {FREQUENCIES.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
                    <Timer className="w-3 h-3 inline mr-1 -mt-0.5" />Window
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      value={form.attendanceWindowHours}
                      onChange={e => setForm(p => ({ ...p, attendanceWindowHours: parseInt(e.target.value) || 48 }))}
                      min={1}
                      max={168}
                      className="w-full px-3 py-2.5 pr-10 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-gray-400 pointer-events-none">hrs</span>
                  </div>
                </div>
              </div>

              {/* Preview */}
              <div className="flex items-center gap-2 px-3.5 py-2.5 bg-gray-50 dark:bg-gray-900/50 rounded-xl">
                <Calendar className="w-4 h-4 text-blue-500 shrink-0" />
                <p className="text-xs text-gray-600 dark:text-gray-300">
                  <span className="font-medium">{form.name || 'This schedule'}</span>
                  {' '}will run every{' '}
                  <span className="font-semibold text-gray-900 dark:text-white">{dayFull(form.dayOfWeek)}</span>
                  {' '}at{' '}
                  <span className="font-semibold text-gray-900 dark:text-white">{form.time}</span>
                  {form.frequency !== 'weekly' && <>, <span className="font-medium">{freqLabel(form.frequency).toLowerCase()}</span></>}
                  . Leaders can mark attendance up to{' '}
                  <span className="font-semibold text-gray-900 dark:text-white">{form.attendanceWindowHours}h</span>
                  {' '}after.
                </p>
              </div>
            </div>

            {/* Form footer */}
            <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-gray-100 dark:border-gray-700/60 bg-gray-50/50 dark:bg-gray-800/50">
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 text-sm font-medium rounded-xl text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex items-center gap-2 px-5 py-2 text-sm font-medium rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 shadow-sm shadow-blue-600/20 transition"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {submitting ? 'Saving...' : editingId ? 'Save changes' : isLeader ? 'Propose schedule' : 'Create schedule'}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Pending approvals — admin only */}
      {isAdmin && pendingSchedules.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <span className="flex items-center justify-center w-5 h-5 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 text-[10px] font-bold">
              {pendingSchedules.length}
            </span>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Pending approval</h3>
          </div>
          {pendingSchedules.map(s => (
            <ScheduleCard
              key={s._id}
              schedule={s}
              isAdmin={isAdmin}
              isPending
              canEdit={canEditSchedule(s)}
              onEdit={() => openEdit(s)}
              onToggle={() => handleToggle(s)}
              onDelete={() => handleDelete(s._id)}
              onApprove={() => handleApprove(s._id)}
              onReject={() => handleReject(s._id)}
              freqLabel={freqLabel}
              dayFull={dayFull}
            />
          ))}
        </div>
      )}

      {/* Schedule list */}
      {activeSchedules.length === 0 && pendingSchedules.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700 p-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center mx-auto mb-3">
            <Calendar className="w-6 h-6 text-gray-400 dark:text-gray-500" />
          </div>
          <p className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-1">
            {isLeader ? 'No meeting schedules yet' : 'No schedules configured'}
          </p>
          <p className="text-xs text-gray-400 dark:text-gray-500 max-w-sm mx-auto">
            {isLeader
              ? 'Propose a meeting schedule for your group — it goes live once an admin approves it.'
              : 'Create a schedule to define when meetings happen. Leaders will see active schedules when marking attendance.'}
          </p>
          {!showForm && (
            <button
              onClick={() => setShowForm(true)}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              {isLeader ? 'Propose schedule' : 'Create first schedule'}
            </button>
          )}
        </div>
      ) : activeSchedules.length > 0 && (
        <div className="space-y-2.5">
          {pendingSchedules.length > 0 && (
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">All schedules</h3>
          )}
          {activeSchedules.map(s => (
            <ScheduleCard
              key={s._id}
              schedule={s}
              isAdmin={isAdmin}
              isPending={false}
              canEdit={canEditSchedule(s)}
              onEdit={() => openEdit(s)}
              onToggle={() => handleToggle(s)}
              onDelete={() => handleDelete(s._id)}
              freqLabel={freqLabel}
              dayFull={dayFull}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function ScheduleCard({
  schedule: s,
  isAdmin,
  isPending,
  canEdit,
  onEdit,
  onToggle,
  onDelete,
  onApprove,
  onReject,
  freqLabel,
  dayFull,
}: {
  schedule: ServiceScheduleItem
  isAdmin: boolean
  isPending: boolean
  canEdit: boolean
  onEdit: () => void
  onToggle: () => void
  onDelete: () => void
  onApprove?: () => void
  onReject?: () => void
  freqLabel: (f: string) => string
  dayFull: (d: string) => string
}) {
  const status = s.status || 'approved'
  const statusCfg = STATUS_CFG[status] || STATUS_CFG.approved
  const StatusIcon = statusCfg.icon
  const colors = SCOPE_COLORS[s.scope] || SCOPE_COLORS.global
  const ScopeIcon = s.scope === 'branch' ? MapPin : s.scope === 'group' ? Users : Globe

  const scopeTarget = s.scope === 'branch' && s.branch
    ? s.branch.name
    : s.scope === 'group' && s.group
      ? s.group.name
      : s.scope === 'global'
        ? 'All campuses'
        : ''

  return (
    <motion.div
      layout
      className={`group rounded-xl border bg-white dark:bg-gray-800 transition overflow-hidden ${
        isPending
          ? 'border-amber-200 dark:border-amber-800/50'
          : s.isActive
            ? 'border-gray-200 dark:border-gray-700'
            : 'border-gray-100 dark:border-gray-800 opacity-50'
      }`}
    >
      <div className="flex items-stretch">
        {/* Left color bar */}
        <div className={`w-1 shrink-0 ${colors.dot}`} />

        <div className="flex-1 min-w-0 px-4 py-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              {/* Title row */}
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-sm font-semibold text-gray-900 dark:text-white truncate">{s.name}</h4>
                {!s.isActive && status === 'approved' && (
                  <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded-md bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400">
                    Paused
                  </span>
                )}
              </div>

              {/* Details row */}
              <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                  <ScopeIcon className={`w-3 h-3 ${colors.icon}`} />
                  <span className="font-medium">{scopeTarget}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                  <Calendar className="w-3 h-3" />
                  {dayFull(s.dayOfWeek)}s at {s.time}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                  <Repeat className="w-3 h-3" />
                  {freqLabel(s.frequency)}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                  <Timer className="w-3 h-3" />
                  {s.attendanceWindowHours}h window
                </span>
              </div>

              {/* Proposed by / rejection */}
              {s.proposedBy && (
                <p className="flex items-center gap-1 text-[11px] text-gray-400 dark:text-gray-500 mt-1.5">
                  <User className="w-3 h-3" />
                  Proposed by {s.proposedBy.firstName} {s.proposedBy.lastName}
                </p>
              )}
              {status === 'rejected' && s.rejectionReason && (
                <p className="text-[11px] text-red-500 dark:text-red-400 mt-1">
                  Rejected: {s.rejectionReason}
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
              {canEdit && (
                <button onClick={onEdit} title="Edit" className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:text-blue-400 dark:hover:bg-blue-900/20 transition">
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              )}
              {isAdmin && (
                <button onClick={onToggle} title={s.isActive ? 'Pause' : 'Activate'} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:text-gray-300 dark:hover:bg-gray-700 transition">
                  {s.isActive ? <ToggleRight className="w-4 h-4 text-emerald-500" /> : <ToggleLeft className="w-4 h-4" />}
                </button>
              )}
              {isAdmin && (
                <button onClick={onDelete} title="Delete" className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:text-red-400 dark:hover:bg-red-900/20 transition">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Pending action bar */}
      {isPending && isAdmin && onApprove && onReject && (
        <div className="flex items-center gap-2 px-4 py-2.5 border-t border-amber-100 dark:border-amber-800/30 bg-amber-50/50 dark:bg-amber-900/10">
          <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300 flex-1">Awaiting your approval</span>
          <button
            onClick={onReject}
            className="px-3 py-1 text-[11px] font-semibold rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition"
          >
            Reject
          </button>
          <button
            onClick={onApprove}
            className="px-3 py-1 text-[11px] font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition"
          >
            Approve
          </button>
        </div>
      )}
    </motion.div>
  )
}
