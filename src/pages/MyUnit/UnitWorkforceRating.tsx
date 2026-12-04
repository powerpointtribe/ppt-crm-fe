import { useState, useEffect, useCallback } from 'react'
import {
  Loader2,
  Star,
  ChevronLeft,
  ChevronRight,
  Save,
  UserCheck,
  UserX,
} from 'lucide-react'
import { motion } from 'framer-motion'
import {
  workforceRatingService,
  GroupMemberWithRating,
} from '@/services/workforce-rating'
import { showToast } from '@/utils/toast'

interface Props {
  groupId: string
  groupName: string
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const CATEGORIES: { key: 'commitment' | 'character' | 'competence'; label: string; desc: string }[] = [
  { key: 'commitment', label: 'Commitment', desc: 'Consistency in attendance and participation' },
  { key: 'character', label: 'Character', desc: 'Integrity, attitude and interpersonal conduct' },
  { key: 'competence', label: 'Competence', desc: 'Skill and effectiveness in assigned responsibilities' },
]

type DraftRatings = Record<
  string,
  { commitment: number; character: number; competence: number; notes: string }
>

export default function UnitWorkforceRating({ groupId, groupName }: Props) {
  const now = new Date()
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [year, setYear] = useState(now.getFullYear())
  const [members, setMembers] = useState<GroupMemberWithRating[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [drafts, setDrafts] = useState<DraftRatings>({})
  const [expandedMember, setExpandedMember] = useState<string | null>(null)

  const loadMembers = useCallback(() => {
    setLoading(true)
    workforceRatingService
      .getGroupMembers(groupId, month, year)
      .then((data) => {
        setMembers(data)
        const d: DraftRatings = {}
        for (const m of data) {
          d[m._id] = {
            commitment: m.rating?.commitment ?? 0,
            character: m.rating?.character ?? 0,
            competence: m.rating?.competence ?? 0,
            notes: m.rating?.notes ?? '',
          }
        }
        setDrafts(d)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [groupId, month, year])

  useEffect(() => {
    loadMembers()
  }, [loadMembers])

  const prevMonth = () => {
    if (month === 1) {
      setMonth(12)
      setYear(year - 1)
    } else {
      setMonth(month - 1)
    }
  }

  const nextMonth = () => {
    const isCurrentMonth = month === now.getMonth() + 1 && year === now.getFullYear()
    if (isCurrentMonth) return
    if (month === 12) {
      setMonth(1)
      setYear(year + 1)
    } else {
      setMonth(month + 1)
    }
  }

  const isCurrentMonth = month === now.getMonth() + 1 && year === now.getFullYear()

  const updateDraft = (memberId: string, field: string, value: number | string) => {
    setDrafts((prev) => ({
      ...prev,
      [memberId]: { ...prev[memberId], [field]: value },
    }))
  }

  const saveMemberRating = async (memberId: string) => {
    const d = drafts[memberId]
    if (!d || d.commitment === 0 || d.character === 0 || d.competence === 0) {
      showToast.error('All three categories must be rated (1-5)')
      return
    }

    setSaving(true)
    try {
      await workforceRatingService.rateMember({
        memberId,
        groupId,
        month,
        year,
        commitment: d.commitment,
        character: d.character,
        competence: d.competence,
        notes: d.notes || undefined,
      })
      showToast.success('Rating saved')
      loadMembers()
    } catch (err: any) {
      showToast.error(err?.response?.data?.message || 'Failed to save rating')
    } finally {
      setSaving(false)
    }
  }

  const ratedCount = members.filter((m) => m.rating).length

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Month navigator */}
      <div className="flex items-center justify-between bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 px-4 py-3">
        <button
          onClick={prevMonth}
          className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition"
        >
          <ChevronLeft className="w-5 h-5 text-gray-600 dark:text-gray-300" />
        </button>
        <div className="text-center">
          <p className="text-sm font-semibold text-gray-900 dark:text-white">
            {MONTHS[month - 1]} {year}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {ratedCount}/{members.length} rated
          </p>
        </div>
        <button
          onClick={nextMonth}
          disabled={isCurrentMonth}
          className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition disabled:opacity-30"
        >
          <ChevronRight className="w-5 h-5 text-gray-600 dark:text-gray-300" />
        </button>
      </div>

      {/* Member rating cards */}
      <div className="space-y-2">
        {members.map((m) => {
          const draft = drafts[m._id]
          const isExpanded = expandedMember === m._id
          const hasRating = m.rating !== null
          const overall = draft
            ? draft.commitment && draft.character && draft.competence
              ? +((draft.commitment + draft.character + draft.competence) / 3).toFixed(1)
              : null
            : null

          return (
            <motion.div
              key={m._id}
              layout
              className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden"
            >
              {/* Member header */}
              <button
                onClick={() =>
                  setExpandedMember(isExpanded ? null : m._id)
                }
                className="w-full flex items-center justify-between p-3 text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {m.profilePicture ? (
                    <img
                      src={m.profilePicture}
                      alt=""
                      className="w-9 h-9 rounded-full object-cover flex-shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-medium text-gray-600 dark:text-gray-300">
                        {m.firstName[0]}
                        {m.lastName[0]}
                      </span>
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {m.firstName} {m.lastName}
                    </p>
                    <div className="flex items-center gap-2">
                      {m.isActive ? (
                        <span className="inline-flex items-center gap-0.5 text-xs text-emerald-600 dark:text-emerald-400">
                          <UserCheck className="w-3 h-3" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 text-xs text-red-600 dark:text-red-400">
                          <UserX className="w-3 h-3" /> Inactive
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {hasRating && overall !== null ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 dark:bg-amber-900/30 rounded-lg">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      <span className="text-sm font-semibold text-amber-700 dark:text-amber-300">
                        {overall}
                      </span>
                    </span>
                  ) : (
                    <span className="text-xs text-gray-400 dark:text-gray-500">
                      Not rated
                    </span>
                  )}
                </div>
              </button>

              {/* Expanded rating form */}
              {isExpanded && draft && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="border-t border-gray-100 dark:border-gray-700 px-3 pb-3"
                >
                  <div className="pt-3 space-y-4">
                    {CATEGORIES.map((cat) => (
                      <div key={cat.key}>
                        <div className="flex items-center justify-between mb-1.5">
                          <div>
                            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                              {cat.label}
                            </p>
                            <p className="text-xs text-gray-400 dark:text-gray-500">
                              {cat.desc}
                            </p>
                          </div>
                          <span className="text-sm font-semibold text-gray-900 dark:text-white w-6 text-center">
                            {draft[cat.key] || '-'}
                          </span>
                        </div>
                        <div className="flex gap-1.5">
                          {[1, 2, 3, 4, 5].map((v) => (
                            <button
                              key={v}
                              onClick={() => updateDraft(m._id, cat.key, v)}
                              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                                draft[cat.key] === v
                                  ? 'bg-blue-600 text-white shadow-sm'
                                  : draft[cat.key] >= v
                                    ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                                    : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                              }`}
                            >
                              {v}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}

                    {/* Notes */}
                    <div>
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                        Notes (optional)
                      </label>
                      <textarea
                        value={draft.notes}
                        onChange={(e) =>
                          updateDraft(m._id, 'notes', e.target.value)
                        }
                        rows={2}
                        placeholder="Any observations or feedback..."
                        className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-sm resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    {/* Save button */}
                    <button
                      onClick={() => saveMemberRating(m._id)}
                      disabled={
                        saving ||
                        !draft.commitment ||
                        !draft.character ||
                        !draft.competence
                      }
                      className="w-full flex items-center justify-center gap-2 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium text-sm transition"
                    >
                      {saving ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      Save Rating
                    </button>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )
        })}
      </div>

      {members.length === 0 && (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          <Star className="w-10 h-10 mx-auto mb-2 opacity-40" />
          <p className="text-sm">No members to rate in this group</p>
        </div>
      )}
    </div>
  )
}
