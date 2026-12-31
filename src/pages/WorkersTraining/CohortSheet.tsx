import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Sheet, field, fieldLabel, primaryButton, quietButton } from '@/components/ui/Kit'
import { trainingService, type Cohort, type CohortType } from '@/services/workers-training'
import { showToast } from '@/utils/toast'
import { errorOf, inputDate, PROGRAMMES } from './parts'

const optional = <span className="font-normal text-gray-400">(optional)</span>

/** Start a cohort, or edit one. */
export default function CohortSheet({
  campusId,
  cohort,
  onClose,
  onSaved,
}: {
  campusId: string
  cohort?: Cohort
  onClose: () => void
  onSaved: (cohort: Cohort) => void
}) {
  const [name, setName] = useState(cohort?.name || '')
  const [type, setType] = useState<CohortType>(cohort?.type || 'DAVID_COMPANY')
  const [startDate, setStartDate] = useState(inputDate(cohort?.startDate))
  const [endDate, setEndDate] = useState(inputDate(cohort?.endDate))
  const [closes, setCloses] = useState(inputDate(cohort?.registrationEndDate))
  const [limit, setLimit] = useState(cohort?.maxParticipants ? String(cohort.maxParticipants) : '')
  const [minimum, setMinimum] = useState(String(cohort?.minimumAttendance ?? 75))
  const [cost, setCost] = useState(cohort?.cost ? String(cohort.cost) : '')
  const [venue, setVenue] = useState(cohort?.venue || '')
  const [meetingDays, setMeetingDays] = useState(cohort?.meetingDays || '')
  const [meetingTime, setMeetingTime] = useState(cohort?.meetingTime || '')
  const [description, setDescription] = useState(cohort?.description || '')
  const [saving, setSaving] = useState(false)

  const enrolled = cohort?.currentParticipants || 0
  const min = Number(minimum)
  const problem = !name.trim()
    ? 'Give the cohort a name'
    : !startDate || !endDate
      ? 'Pick the start and end dates'
      : endDate < startDate
        ? 'The end date cannot be before the start date'
        : limit && (!Number.isInteger(Number(limit)) || Number(limit) < 0)
          ? 'Places must be a whole number'
          : limit && Number(limit) > 0 && Number(limit) < enrolled
            ? `${enrolled} people are already enrolled`
            : !Number.isInteger(min) || min < 0 || min > 100
              ? 'The pass mark is between 0 and 100'
              : cost && (Number.isNaN(Number(cost)) || Number(cost) < 0)
                ? 'Enter the fee as a number'
                : ''

  const submit = async () => {
    if (problem || saving) return
    setSaving(true)
    const blank = (v: string) => v.trim() || null
    const body = {
      name: name.trim(),
      type,
      startDate,
      endDate,
      registrationEndDate: closes || null,
      maxParticipants: limit ? Number(limit) : 0,
      minimumAttendance: min,
      cost: cost ? Number(cost) : 0,
      venue: blank(venue),
      meetingDays: blank(meetingDays),
      meetingTime: blank(meetingTime),
      description: blank(description),
    }
    try {
      const saved = cohort ? await trainingService.updateCohort(cohort._id, body) : await trainingService.createCohort(campusId, body)
      showToast.success(cohort ? 'Cohort updated' : 'Cohort created')
      onSaved(saved)
    } catch (err) {
      showToast.error(errorOf(err, 'Could not save the cohort'))
      setSaving(false)
    }
  }

  return (
    <Sheet
      wide
      title={cohort ? `Edit ${cohort.name}` : 'New cohort'}
      hint={cohort ? undefined : 'A cohort is one group of people going through a training together.'}
      onClose={onClose}
      onSubmit={submit}
      footer={
        <>
          {problem && <p className="mr-auto self-center text-xs text-gray-500 dark:text-gray-400">{problem}</p>}
          <button type="button" onClick={onClose} className={quietButton}>Cancel</button>
          <button type="submit" disabled={!!problem || saving} className={primaryButton}>
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {cohort ? 'Save' : 'Create cohort'}
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <label htmlFor="co-name" className={fieldLabel}>Name</label>
          <input id="co-name" autoFocus={!cohort} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="e.g. David Company, January 2027" className={field} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="co-type" className={fieldLabel}>Programme</label>
          <select id="co-type" value={type} onChange={(e) => setType(e.target.value as CohortType)} className={field}>
            {PROGRAMMES.map((p) => (
              <option key={p.key} value={p.key}>{p.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="co-start" className={fieldLabel}>Starts</label>
          <input id="co-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={field} />
        </div>
        <div>
          <label htmlFor="co-end" className={fieldLabel}>Ends</label>
          <input id="co-end" type="date" min={startDate} value={endDate} onChange={(e) => setEndDate(e.target.value)} className={field} />
        </div>
        <div>
          <label htmlFor="co-days" className={fieldLabel}>Meets on {optional}</label>
          <input id="co-days" value={meetingDays} onChange={(e) => setMeetingDays(e.target.value)} maxLength={100} placeholder="e.g. Saturdays" className={field} />
        </div>
        <div>
          <label htmlFor="co-time" className={fieldLabel}>Time {optional}</label>
          <input id="co-time" value={meetingTime} onChange={(e) => setMeetingTime(e.target.value)} maxLength={50} placeholder="e.g. 10:00 AM" className={field} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="co-venue" className={fieldLabel}>Venue {optional}</label>
          <input id="co-venue" value={venue} onChange={(e) => setVenue(e.target.value)} maxLength={200} className={field} />
        </div>
        <div>
          <label htmlFor="co-limit" className={fieldLabel}>Places {optional}</label>
          <input id="co-limit" inputMode="numeric" value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="No limit" className={field} />
        </div>
        <div>
          <label htmlFor="co-closes" className={fieldLabel}>Sign-up closes {optional}</label>
          <input id="co-closes" type="date" value={closes} onChange={(e) => setCloses(e.target.value)} className={field} />
        </div>
        <div>
          <label htmlFor="co-min" className={fieldLabel}>Pass mark (% of classes attended)</label>
          <input id="co-min" inputMode="numeric" value={minimum} onChange={(e) => setMinimum(e.target.value)} className={field} />
        </div>
        <div>
          <label htmlFor="co-cost" className={fieldLabel}>Fee in ₦ {optional}</label>
          <input id="co-cost" inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="Free" className={field} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="co-desc" className={fieldLabel}>About this training {optional}</label>
          <textarea id="co-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} className={`${field} h-auto py-2`} />
          <p className="mt-1 text-[11px] text-gray-400">Shown on the public sign-up page.</p>
        </div>
      </div>
    </Sheet>
  )
}
