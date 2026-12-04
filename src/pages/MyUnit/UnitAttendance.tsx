import { useState, useEffect } from 'react'
import { Loader2, CheckCircle2, XCircle, Users, Send } from 'lucide-react'
import { motion } from 'framer-motion'
import { serviceAttendanceService } from '@/services/service-attendance'
import { showToast } from '@/utils/toast'

interface Props {
  groupId: string
  groupName: string
  groupType: string
}

interface MemberItem {
  _id: string
  firstName: string
  lastName: string
}

export default function UnitAttendance({ groupId, groupName, groupType }: Props) {
  const [members, setMembers] = useState<MemberItem[]>([])
  const [presentIds, setPresentIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [result, setResult] = useState<{ present: number; absent: number } | null>(null)

  const today = new Date().toISOString().split('T')[0]

  useEffect(() => {
    setLoading(true)
    setSubmitted(false)
    setResult(null)
    setPresentIds(new Set())

    // Load group members via the overview endpoint
    serviceAttendanceService
      .getGroupMeetingOverview()
      .then((data) => {
        const group = data.groups.find((g: any) => g._id === groupId)
        if (group) {
          // Members aren't in the overview — we need to fetch them differently
          // Use the workforce-rating getGroupMembers which returns member list
          import('@/services/workforce-rating').then(({ workforceRatingService }) => {
            const now = new Date()
            workforceRatingService
              .getGroupMembers(groupId, now.getMonth() + 1, now.getFullYear())
              .then((mems) => {
                setMembers(
                  mems.map((m) => ({
                    _id: m._id,
                    firstName: m.firstName,
                    lastName: m.lastName,
                  })),
                )
              })
              .catch(() => {})
              .finally(() => setLoading(false))
          })
        } else {
          setLoading(false)
        }
      })
      .catch(() => {
        setLoading(false)
      })
  }, [groupId])

  const toggleMember = (id: string) => {
    setPresentIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const markAllPresent = () => {
    setPresentIds(new Set(members.map((m) => m._id)))
  }

  const clearAll = () => {
    setPresentIds(new Set())
  }

  const handleSubmit = async () => {
    if (presentIds.size === 0) {
      showToast.error('Select at least one member as present')
      return
    }

    setSubmitting(true)
    try {
      const res = await serviceAttendanceService.recordGroupMeeting({
        groupId,
        meetingDate: today,
        presentMemberIds: Array.from(presentIds),
      })
      setResult(res)
      setSubmitted(true)
      showToast.success(`Attendance recorded: ${res.present} present, ${res.absent} absent`)
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to record attendance'
      showToast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
      </div>
    )
  }

  if (submitted && result) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center py-16"
      >
        <CheckCircle2 className="w-16 h-16 mx-auto text-emerald-500 mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Attendance Recorded
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">
          {groupName} &middot; {today}
        </p>
        <div className="flex gap-6 justify-center mt-4">
          <div>
            <p className="text-2xl font-bold text-emerald-600">{result.present}</p>
            <p className="text-xs text-gray-500">Present</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-red-500">{result.absent}</p>
            <p className="text-xs text-gray-500">Absent</p>
          </div>
        </div>
        <button
          onClick={() => {
            setSubmitted(false)
            setResult(null)
            setPresentIds(new Set())
          }}
          className="mt-6 px-4 py-2 text-sm text-blue-600 dark:text-blue-400 hover:underline"
        >
          Record another meeting
        </button>
      </motion.div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">
            Mark attendance for today
          </h3>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
            {today} &middot; Tap a member to toggle present/absent
          </p>
        </div>
        <div className="text-sm font-medium text-gray-900 dark:text-white">
          {presentIds.size}/{members.length} present
        </div>
      </div>

      {/* Bulk actions */}
      <div className="flex gap-2">
        <button
          onClick={markAllPresent}
          className="px-3 py-1.5 text-xs font-medium bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition"
        >
          All present
        </button>
        <button
          onClick={clearAll}
          className="px-3 py-1.5 text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition"
        >
          Clear
        </button>
      </div>

      {/* Member toggles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {members.map((m) => {
          const isPresent = presentIds.has(m._id)
          return (
            <button
              key={m._id}
              onClick={() => toggleMember(m._id)}
              className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                isPresent
                  ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800'
                  : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
              }`}
            >
              {isPresent ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
              ) : (
                <XCircle className="w-5 h-5 text-gray-300 dark:text-gray-600 flex-shrink-0" />
              )}
              <span
                className={`text-sm font-medium truncate ${
                  isPresent
                    ? 'text-emerald-900 dark:text-emerald-200'
                    : 'text-gray-700 dark:text-gray-300'
                }`}
              >
                {m.firstName} {m.lastName}
              </span>
            </button>
          )
        })}
      </div>

      {members.length === 0 && (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          <Users className="w-10 h-10 mx-auto mb-2 opacity-40" />
          <p className="text-sm">No members in this group</p>
        </div>
      )}

      {/* Submit */}
      {members.length > 0 && (
        <button
          onClick={handleSubmit}
          disabled={submitting || presentIds.size === 0}
          className="w-full flex items-center justify-center gap-2 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-medium text-sm transition"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
          Submit Attendance
        </button>
      )}
    </div>
  )
}
