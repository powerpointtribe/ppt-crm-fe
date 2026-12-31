import { useCallback, useEffect, useState } from 'react'
import { Check, Link2, Loader2, Trash2, X } from 'lucide-react'
import { Sheet, field, fieldLabel, primaryButton, quietButton } from '@/components/ui/Kit'
import { useAuth } from '@/contexts/AuthContext-unified'
import { groupsService } from '@/services/groups'
import { nameOf, trainingService, type TraineeDetail, type TraineeStatus } from '@/services/workers-training'
import { showToast } from '@/utils/toast'
import { day, errorOf, MemberSearch, STATUSES, Tag } from './parts'

const CHOICES: TraineeStatus[] = ['REGISTERED', 'IN_PROGRESS', 'COMPLETED', 'DROPPED_OUT', 'DEFERRED']

/** One person in a cohort: where they stand, linking, and unit placement. */
export default function PersonSheet({
  id,
  campusId,
  onClose,
  onChanged,
}: {
  id: string
  campusId: string
  onClose: () => void
  onChanged: () => void
}) {
  const { hasPermission } = useAuth()
  const [person, setPerson] = useState<TraineeDetail | null>(null)
  const [busy, setBusy] = useState(false)
  const [reason, setReason] = useState('')
  const [dropping, setDropping] = useState(false)
  const [units, setUnits] = useState<{ _id: string; name: string }[] | null>(null)
  const [unit, setUnit] = useState('')
  const [linking, setLinking] = useState(false)

  const canEdit = hasPermission('workers-training:update-trainee')
  const canPlace = hasPermission('workers-training:assign-trainee-to-unit')
  const canRemove = hasPermission('workers-training:delete-trainee')

  const load = useCallback(() => {
    trainingService
      .trainee(id)
      .then(setPerson)
      .catch((err) => {
        showToast.error(errorOf(err, 'Could not open this person'))
        onClose()
      })
  }, [id, onClose])
  useEffect(load, [load])

  const needsUnit = !!person && person.status === 'COMPLETED' && !!person.member && !person.assignedUnit
  useEffect(() => {
    if (!needsUnit || !canPlace || units) return
    groupsService
      .getUnits({ branchId: campusId, limit: 100, sortBy: 'name', sortOrder: 'asc' })
      .then((r) => setUnits((r.items as any[]).map((u) => ({ _id: u._id, name: u.name }))))
      .catch(() => setUnits([]))
  }, [needsUnit, canPlace, units, campusId])

  const run = async (work: () => Promise<unknown>, done: string, fail: string) => {
    if (busy) return
    setBusy(true)
    try {
      await work()
      showToast.success(done)
      onChanged()
      load()
    } catch (err) {
      showToast.error(errorOf(err, fail))
    } finally {
      setBusy(false)
    }
  }

  if (!person) {
    return (
      <Sheet title="Loading…" onClose={onClose}>
        <div className="h-24 flex items-center justify-center text-gray-400">
          <Loader2 className="w-5 h-5 animate-spin" />
        </div>
      </Sheet>
    )
  }

  const name = nameOf(person)
  const contact = person.member || person.applicant
  const marked = person.cohort.sessions.filter((s) => s.markedAt)
  const attended = new Set(person.sessionsAttended)
  const placed = !!person.assignedUnit

  const setStatus = (status: TraineeStatus) => {
    if (status === person.status) return
    if (status === 'DROPPED_OUT') return setDropping(true)
    run(() => trainingService.updateTrainee(person._id, { status }), `Marked as ${STATUSES[status].label.toLowerCase()}`, 'Could not update')
  }

  const remove = () => {
    if (!window.confirm(`Take ${name} off ${person.cohort.name}? Their attendance in this cohort is deleted.`)) return
    setBusy(true)
    trainingService
      .removeTrainee(person._id)
      .then(() => {
        showToast.success('Removed from the cohort')
        onChanged()
        onClose()
      })
      .catch((err) => {
        showToast.error(errorOf(err, 'Could not remove'))
        setBusy(false)
      })
  }

  const facts: [string, string | undefined][] = [
    ['Phone', contact?.phone],
    ['Email', contact?.email],
    ['Joined', day(person.enrollmentDate)],
    ['Completed', person.completionDate ? day(person.completionDate) : undefined],
    ['Emergency contact', [person.emergencyContact, person.emergencyPhone].filter(Boolean).join(' · ') || undefined],
    ['Medical note', person.medicalNotes],
    ['Left because', person.dropoutReason],
  ]

  return (
    <Sheet
      wide
      title={name}
      hint={person.cohort.name}
      onClose={onClose}
      footer={
        <>
          {canRemove && !placed && (
            <button type="button" onClick={remove} disabled={busy} className={`${quietButton} mr-auto hover:text-red-500 hover:border-red-200`}>
              <Trash2 className="w-3.5 h-3.5" />
              Remove from cohort
            </button>
          )}
          <button type="button" onClick={onClose} className={quietButton}>Close</button>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Tag {...STATUSES[person.status]} />
        {marked.length > 0 && (
          <span className="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
            Attended {marked.filter((s) => attended.has(s._id)).length} of {marked.length} classes
          </span>
        )}
        {placed && <span className="text-xs text-gray-500 dark:text-gray-400">Placed in {person.assignedUnit!.name}</span>}
      </div>

      {marked.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {marked.map((s) => {
            const was = attended.has(s._id)
            return (
              <span
                key={s._id}
                title={`${s.title}: ${was ? 'present' : 'absent'}`}
                className={`inline-flex items-center gap-1 h-6 px-2 rounded-full text-[11px] font-medium ${
                  was
                    ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
                }`}
              >
                {was ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                {s.title}
              </span>
            )
          })}
        </div>
      )}

      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
        {facts
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="text-[11px] text-gray-400">{k}</dt>
              <dd className="text-sm text-gray-900 dark:text-white break-words">{v}</dd>
            </div>
          ))}
      </dl>

      {!person.member && (
        <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-900/30 space-y-2">
          <p className="text-xs text-amber-800 dark:text-amber-300">
            {person.applicant?.firstName} signed up through the public link and is not linked to a member record yet. Link them so
            they can be placed in a unit.
          </p>
          {canEdit && person.suggestedMember && !linking && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => run(() => trainingService.link(person._id, person.suggestedMember!._id), 'Linked to the member record', 'Could not link')}
                className={primaryButton}
              >
                <Link2 className="w-3.5 h-3.5" />
                Link to {person.suggestedMember.firstName} {person.suggestedMember.lastName}
              </button>
              <button type="button" onClick={() => setLinking(true)} className={quietButton}>Someone else</button>
            </div>
          )}
          {canEdit && (!person.suggestedMember || linking) && (
            <MemberSearch
              campusId={campusId}
              placeholder="Find their member record by name"
              onPick={(m) => run(() => trainingService.link(person._id, m._id), `Linked to ${m.firstName} ${m.lastName}`, 'Could not link')}
            />
          )}
        </div>
      )}

      {canEdit && !placed && (
        <div>
          <span className={fieldLabel}>Where they stand</span>
          <div className="flex flex-wrap gap-1.5">
            {CHOICES.map((s) => (
              <button
                key={s}
                type="button"
                disabled={busy}
                aria-pressed={person.status === s}
                onClick={() => setStatus(s)}
                className={`h-8 px-3 rounded-full border text-xs font-medium transition ${
                  person.status === s
                    ? 'border-[#13A89E] bg-[#E7F4F2] dark:bg-teal-900/20 text-[#0f8f86]'
                    : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-[#13A89E]/40'
                }`}
              >
                {STATUSES[s].label}
              </button>
            ))}
          </div>
          {dropping && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input
                autoFocus
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={500}
                placeholder="Why did they leave? (optional)"
                className={`${field} flex-1 min-w-[12rem]`}
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setDropping(false)
                  run(
                    () => trainingService.updateTrainee(person._id, { status: 'DROPPED_OUT', dropoutReason: reason.trim() || null }),
                    'Marked as dropped out',
                    'Could not update',
                  )
                }}
                className={primaryButton}
              >
                Confirm
              </button>
              <button type="button" onClick={() => setDropping(false)} className={quietButton}>Cancel</button>
            </div>
          )}
        </div>
      )}

      {needsUnit && canPlace && (
        <div className="p-3 rounded-lg bg-[#F3FAF9] dark:bg-teal-900/10 border border-[#13A89E]/20">
          <label htmlFor="place-unit" className={fieldLabel}>Place {contact?.firstName} in a unit</label>
          <div className="flex flex-wrap items-center gap-2">
            <select id="place-unit" value={unit} onChange={(e) => setUnit(e.target.value)} className={`${field} flex-1 min-w-[10rem]`}>
              <option value="">{units === null ? 'Loading units…' : units.length ? 'Choose a unit' : 'This campus has no units yet'}</option>
              {(units || []).map((u) => (
                <option key={u._id} value={u._id}>{u.name}</option>
              ))}
            </select>
            <button
              type="button"
              disabled={!unit || busy}
              onClick={() => run(() => trainingService.place(person._id, unit), 'Placed in the unit', 'Could not place them')}
              className={primaryButton}
            >
              {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Place
            </button>
          </div>
          <p className="mt-1.5 text-[11px] text-gray-500 dark:text-gray-400">This makes them a member of the unit straight away.</p>
        </div>
      )}
    </Sheet>
  )
}
