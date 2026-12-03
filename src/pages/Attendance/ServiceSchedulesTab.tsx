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
} from 'lucide-react'
import { serviceAttendanceService, ServiceScheduleItem } from '@/services/service-attendance'
import { showToast } from '@/utils/toast'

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
  { value: 'weekly', label: 'Every week' },
  { value: 'biweekly', label: 'Every 2 weeks' },
  { value: 'monthly_first', label: '1st week of month' },
  { value: 'monthly_second', label: '2nd week of month' },
  { value: 'monthly_third', label: '3rd week of month' },
  { value: 'monthly_fourth', label: '4th week of month' },
  { value: 'monthly_last', label: 'Last week of month' },
]

const SCOPES = [
  { value: 'global', label: 'Global (all campuses)', icon: Globe },
  { value: 'branch', label: 'Campus-specific', icon: MapPin },
  { value: 'group', label: 'Unit/District-specific', icon: Users },
]

const SCOPE_BADGE: Record<string, { bg: string; text: string; label: string }> = {
  global: { bg: 'bg-blue-50 dark:bg-blue-900/20', text: 'text-blue-700 dark:text-blue-300', label: 'global' },
  branch: { bg: 'bg-amber-50 dark:bg-amber-900/20', text: 'text-amber-700 dark:text-amber-300', label: 'campus' },
  group: { bg: 'bg-purple-50 dark:bg-purple-900/20', text: 'text-purple-700 dark:text-purple-300', label: 'group' },
}

interface BranchOption { _id: string; name: string }
interface GroupOption { _id: string; name: string; type: string }

export default function ServiceSchedulesTab() {
  const [schedules, setSchedules] = useState<ServiceScheduleItem[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [branches, setBranches] = useState<BranchOption[]>([])
  const [groups, setGroups] = useState<GroupOption[]>([])
  const [submitting, setSubmitting] = useState(false)

  // Form state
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
    loadSchedules()
    loadBranchesAndGroups()
  }, [])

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

  const loadBranchesAndGroups = async () => {
    const { apiService } = await import('@/services/api')

    // Load independently so one failure doesn't block the other
    try {
      const branchRes = await apiService.get<any>('/branches')
      const arr = (branchRes as any)?.data
      setBranches(Array.isArray(arr) ? arr : [])
    } catch { /* non-critical */ }

    try {
      // type is an enum — fetch districts and units separately then merge
      const [dRes, uRes] = await Promise.all([
        apiService.get<any>('/groups', { params: { limit: 200, type: 'district' } }),
        apiService.get<any>('/groups', { params: { limit: 200, type: 'unit' } }),
      ])
      const dArr = (dRes as any)?.data?.data || (dRes as any)?.data || []
      const uArr = (uRes as any)?.data?.data || (uRes as any)?.data || []
      const merged = [...(Array.isArray(dArr) ? dArr : []), ...(Array.isArray(uArr) ? uArr : [])]
      setGroups(merged)
    } catch { /* non-critical */ }
  }

  const resetForm = () => {
    setForm({
      name: '',
      scope: 'global',
      branch: '',
      group: '',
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

  const handleSubmit = async (e: React.FormEvent) => {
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

  const handleToggle = async (s: ServiceScheduleItem) => {
    try {
      await serviceAttendanceService.updateSchedule(s._id, { isActive: !s.isActive })
      setSchedules((prev) =>
        prev.map((item) => (item._id === s._id ? { ...item, isActive: !item.isActive } : item)),
      )
      showToast.success(s.isActive ? 'Schedule deactivated' : 'Schedule activated')
    } catch {
      showToast.error('Failed to update schedule')
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await serviceAttendanceService.deleteSchedule(id)
      setSchedules((prev) => prev.filter((s) => s._id !== id))
      showToast.success('Schedule deleted')
    } catch {
      showToast.error('Failed to delete schedule')
    }
  }

  const freqLabel = (f: string) => FREQUENCIES.find((x) => x.value === f)?.label || f
  const dayLabel = (d: string) => DAYS.find((x) => x.value === d)?.label || d

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Service Schedules</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Configure recurring meetings and services. Leaders see active schedules when marking attendance.
          </p>
        </div>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition"
          >
            <Plus className="w-4 h-4" />
            Add Schedule
          </button>
        )}
      </div>

      {/* Create / Edit form */}
      <AnimatePresence>
        {showForm && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleSubmit}
            className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-5 space-y-4 overflow-hidden"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900 dark:text-white">
                {editingId ? 'Edit Schedule' : 'New Schedule'}
              </h3>
              <button type="button" onClick={resetForm} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  Schedule name
                </label>
                <input
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Sunday Service, Bible Study, DC Meeting"
                  required
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  Scope
                </label>
                <select
                  value={form.scope}
                  onChange={(e) => setForm((p) => ({ ...p, scope: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500/40"
                >
                  {SCOPES.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </div>

              {form.scope === 'branch' && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                    Campus
                  </label>
                  <select
                    value={form.branch}
                    onChange={(e) => setForm((p) => ({ ...p, branch: e.target.value }))}
                    required
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500/40"
                  >
                    <option value="">Select campus</option>
                    {branches.map((b) => (
                      <option key={b._id} value={b._id}>{b.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {form.scope === 'group' && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                    Unit / District
                  </label>
                  <select
                    value={form.group}
                    onChange={(e) => setForm((p) => ({ ...p, group: e.target.value }))}
                    required
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500/40"
                  >
                    <option value="">Select group</option>
                    {groups.map((g) => (
                      <option key={g._id} value={g._id}>{g.name} ({g.type})</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  Day of the week
                </label>
                <select
                  value={form.dayOfWeek}
                  onChange={(e) => setForm((p) => ({ ...p, dayOfWeek: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500/40"
                >
                  {DAYS.map((d) => (
                    <option key={d.value} value={d.value}>{d.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  Time
                </label>
                <input
                  type="time"
                  value={form.time}
                  onChange={(e) => setForm((p) => ({ ...p, time: e.target.value }))}
                  required
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  Frequency
                </label>
                <select
                  value={form.frequency}
                  onChange={(e) => setForm((p) => ({ ...p, frequency: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500/40"
                >
                  {FREQUENCIES.map((f) => (
                    <option key={f.value} value={f.value}>{f.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  Attendance window (hours)
                </label>
                <input
                  type="number"
                  value={form.attendanceWindowHours}
                  onChange={(e) => setForm((p) => ({ ...p, attendanceWindowHours: parseInt(e.target.value) || 48 }))}
                  min={1}
                  max={168}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500/40"
                />
                <p className="text-[11px] text-gray-400 mt-1">How long leaders have to mark attendance after a meeting</p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 text-sm font-medium rounded-lg text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition"
              >
                {submitting ? 'Saving...' : editingId ? 'Update' : 'Create Schedule'}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Schedule list */}
      {schedules.length === 0 ? (
        <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-10 text-center">
          <Calendar className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">No service schedules yet</p>
          <p className="text-xs text-gray-400 dark:text-gray-500">
            Add a schedule to configure when meetings happen and how long leaders have to mark attendance.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {schedules.map((s) => {
            const badge = SCOPE_BADGE[s.scope] || SCOPE_BADGE.global
            return (
              <motion.div
                key={s._id}
                layout
                className={`rounded-xl border bg-white dark:bg-gray-800 p-4 transition ${
                  s.isActive
                    ? 'border-gray-200 dark:border-gray-700'
                    : 'border-gray-100 dark:border-gray-800 opacity-60'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-gray-900 dark:text-white text-sm">
                        {s.name}
                      </h3>
                      <span className={`text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full ${badge.bg} ${badge.text}`}>
                        {badge.label}
                      </span>
                      {!s.isActive && (
                        <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400">
                          Inactive
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {dayLabel(s.dayOfWeek)} &middot; {freqLabel(s.frequency)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {s.time}
                      </span>
                      <span>{s.attendanceWindowHours}h window</span>
                    </div>
                    {s.scope === 'branch' && s.branch && (
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                        Campus: {s.branch.name}
                      </p>
                    )}
                    {s.scope === 'group' && s.group && (
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                        {s.group.type === 'district' ? 'District' : 'Unit'}: {s.group.name}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => handleToggle(s)}
                      title={s.isActive ? 'Deactivate' : 'Activate'}
                      className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:text-gray-300 dark:hover:bg-gray-700 transition"
                    >
                      {s.isActive ? <ToggleRight className="w-4 h-4 text-green-500" /> : <ToggleLeft className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => openEdit(s)}
                      className="p-1.5 rounded-md text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:text-blue-400 dark:hover:bg-blue-900/20 transition"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(s._id)}
                      className="p-1.5 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:text-red-400 dark:hover:bg-red-900/20 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}
