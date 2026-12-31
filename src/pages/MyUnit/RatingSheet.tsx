import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Loader2, Star, ChevronRight, ExternalLink, X } from 'lucide-react'
import { motion } from 'framer-motion'
import type { GroupMemberWithRating, WorkforceRatingItem } from '@/services/workforce-rating'
import { AttendanceMeter, MemberAvatar, StatusLabel, fullName } from './shared'

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

export const SCALE = ['Poor', 'Fair', 'Good', 'Very good', 'Excellent']

type ScoreKey = 'commitment' | 'character' | 'competence'
type NoteKey = 'commitmentNote' | 'characterNote' | 'competenceNote'

const CATEGORIES: { key: ScoreKey; noteKey: NoteKey; label: string; desc: string }[] = [
  { key: 'commitment', noteKey: 'commitmentNote', label: 'Commitment', desc: 'Shows up and takes part consistently' },
  { key: 'character', noteKey: 'characterNote', label: 'Character', desc: 'Integrity, attitude and how they treat others' },
  { key: 'competence', noteKey: 'competenceNote', label: 'Competence', desc: 'Skill and effectiveness in their role' },
]

export interface Draft {
  commitment: number
  character: number
  competence: number
  commitmentNote: string
  characterNote: string
  competenceNote: string
  notes: string
}

export const toDraft = (r: WorkforceRatingItem | null): Draft => ({
  commitment: r?.commitment ?? 0,
  character: r?.character ?? 0,
  competence: r?.competence ?? 0,
  commitmentNote: r?.commitmentNote ?? '',
  characterNote: r?.characterNote ?? '',
  competenceNote: r?.competenceNote ?? '',
  notes: r?.notes ?? '',
})

export const sameDraft = (a: Draft, b: Draft) =>
  (Object.keys(a) as (keyof Draft)[]).every((k) => a[k] === b[k])

export const overallOf = (d: Draft) =>
  d.commitment && d.character && d.competence
    ? +((d.commitment + d.character + d.competence) / 3).toFixed(1)
    : null

const NOTE_INPUT =
  'w-full px-3 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-sm resize-none focus:ring-2 focus:ring-[#13A89E]/30 focus:border-[#13A89E] outline-none placeholder:text-gray-400'

/** One connected 1-5 scale. Everything up to the chosen score fills in. */
function ScoreScale({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (v: number) => void
}) {
  return (
    <div>
      <div
        role="radiogroup"
        aria-label={`${label} score`}
        className="grid grid-cols-5 gap-px rounded-xl overflow-hidden bg-gray-200 dark:bg-gray-700 ring-1 ring-gray-200 dark:ring-gray-700"
      >
        {[1, 2, 3, 4, 5].map((v) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={value === v}
            aria-label={`${v}, ${SCALE[v - 1]}`}
            onClick={() => onChange(v)}
            className={`h-11 text-[15px] font-semibold tabular-nums transition-colors ${
              value === v
                ? 'bg-[#13A89E] text-white'
                : value > v
                  ? 'bg-[#CDEBE7] dark:bg-[#13A89E]/30 text-[#0A544F] dark:text-[#8fe3db]'
                  : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'
            }`}
          >
            {v}
          </button>
        ))}
      </div>
      <div className="flex justify-between mt-1 text-[10px] uppercase tracking-wide text-gray-400 dark:text-gray-500">
        <span>Poor</span>
        <span>Excellent</span>
      </div>
    </div>
  )
}

export function RatingSheet({
  member,
  draft,
  saved,
  position,
  hasNext,
  saving,
  onChange,
  onSave,
  onSkip,
  onClose,
  onProfile,
}: {
  member: GroupMemberWithRating
  draft: Draft
  saved: boolean
  position: string
  hasNext: boolean
  saving: boolean
  onChange: (field: keyof Draft, value: number | string) => void
  onSave: (thenNext: boolean) => void
  onSkip: () => void
  onClose: () => void
  onProfile: () => void
}) {
  const [noteFor, setNoteFor] = useState<Record<string, boolean>>({})
  const overall = overallOf(draft)
  const dirty = !saved
  const missing = CATEGORIES.filter((c) => !draft[c.key])

  // New member in the sheet: collapse the optional note boxes again.
  useEffect(() => setNoteFor({}), [member._id])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  // Rendered on the body so it covers the whole screen, above the app's floating buttons.
  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-end sm:items-stretch sm:justify-end">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-gray-900/40 backdrop-blur-[1px]"
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={`Rate ${fullName(member)}`}
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className="relative w-full sm:w-[26rem] max-h-[92vh] sm:max-h-none flex flex-col bg-white dark:bg-gray-800 rounded-t-2xl sm:rounded-none shadow-2xl"
      >
        <div className="sm:hidden mx-auto mt-2 w-9 h-1 rounded-full bg-gray-200 dark:bg-gray-600" />

        {/* Who is being rated */}
        <div className="flex items-center gap-3 px-4 pt-3 pb-3 border-b border-gray-100 dark:border-gray-700">
          <MemberAvatar member={member} />
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold text-gray-900 dark:text-white truncate leading-tight">
              {fullName(member)}
            </p>
            <div className="flex items-center gap-2.5 mt-0.5">
              <StatusLabel active={member.isActive} />
              <AttendanceMeter member={member} />
            </div>
          </div>
          <span className="text-[11px] text-gray-400 dark:text-gray-500 tabular-nums whitespace-nowrap">{position}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 -mr-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* The three scores */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
          {CATEGORIES.map((cat) => {
            const score = draft[cat.key]
            const showNote = noteFor[cat.key] || !!draft[cat.noteKey]
            return (
              <section key={cat.key}>
                <div className="flex items-baseline justify-between gap-2 mb-2">
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-white leading-tight">{cat.label}</h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{cat.desc}</p>
                  </div>
                  <span
                    className={`text-xs font-medium whitespace-nowrap ${
                      score ? 'text-[#13A89E]' : 'text-gray-300 dark:text-gray-600'
                    }`}
                  >
                    {score ? SCALE[score - 1] : 'Not scored'}
                  </span>
                </div>
                <ScoreScale label={cat.label} value={score} onChange={(v) => onChange(cat.key, v)} />
                {showNote ? (
                  <textarea
                    value={draft[cat.noteKey]}
                    onChange={(e) => onChange(cat.noteKey, e.target.value)}
                    rows={2}
                    autoFocus={noteFor[cat.key] && !draft[cat.noteKey]}
                    placeholder={`Note on ${cat.label.toLowerCase()} (optional)`}
                    className={`${NOTE_INPUT} mt-2`}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setNoteFor((p) => ({ ...p, [cat.key]: true }))}
                    className="mt-1 text-xs font-medium text-gray-500 dark:text-gray-400 hover:text-[#13A89E]"
                  >
                    + Add a note
                  </button>
                )}
              </section>
            )
          })}

          <section>
            <h4 className="text-sm font-semibold text-gray-900 dark:text-white leading-tight mb-2">
              General note <span className="font-normal text-gray-400">(optional)</span>
            </h4>
            <textarea
              value={draft.notes}
              onChange={(e) => onChange('notes', e.target.value)}
              rows={2}
              aria-label="General note"
              placeholder="Anything else worth recording this month"
              className={NOTE_INPUT}
            />
          </section>

          <button
            type="button"
            onClick={onProfile}
            className="inline-flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-100"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Open full profile
          </button>
        </div>

        {/* Result and actions, always in reach */}
        <div className="border-t border-gray-100 dark:border-gray-700 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-white dark:bg-gray-800">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              {overall ? (
                <p className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-300">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                  <span className="text-lg font-semibold text-gray-900 dark:text-white tabular-nums leading-none">
                    {overall.toFixed(1)}
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">{saved ? 'overall · saved' : 'overall'}</span>
                </p>
              ) : (
                <p className="text-xs text-gray-500 dark:text-gray-400 leading-snug">
                  <span className="font-medium text-gray-700 dark:text-gray-200">
                    {missing.length} of 3 still to score
                  </span>
                  <br />
                  {missing.map((c) => c.label).join(', ')}
                </p>
              )}
            </div>
            {hasNext && (
              <button
                type="button"
                onClick={onSkip}
                disabled={saving}
                className="h-10 px-3 rounded-xl text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-40 transition"
              >
                Skip
              </button>
            )}
            <button
              type="button"
              onClick={() => onSave(hasNext)}
              disabled={saving || !overall || !dirty}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-[#13A89E] hover:bg-[#0f8f86] text-white text-sm font-semibold disabled:bg-gray-200 disabled:text-gray-400 dark:disabled:bg-gray-700 dark:disabled:text-gray-500 disabled:cursor-not-allowed transition"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {hasNext ? 'Save and next' : 'Save'}
              {hasNext && !saving && <ChevronRight className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </motion.div>
    </div>,
    document.body,
  )
}

