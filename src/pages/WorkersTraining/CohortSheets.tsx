import { useEffect, useState } from 'react'
import { Check, Loader2, X } from 'lucide-react'
import { Sheet, field, fieldLabel, primaryButton, quietButton } from '@/components/ui/Kit'
import { trainingService, type Cohort, type CohortClass, type RegisterRow } from '@/services/workers-training'
import { showToast } from '@/utils/toast'
import { day, errorOf, inputDate, MemberSearch } from './parts'

/** Add members of the campus to a cohort. */
export function EnrolSheet({ cohort, onClose, onDone }: { cohort: Cohort; onClose: () => void; onDone: () => void }) {
  const [picked, setPicked] = useState<any[]>([])
  const [saving, setSaving] = useState(false)
  const left = cohort.maxParticipants > 0 ? cohort.maxParticipants - cohort.currentParticipants : null
  const over = left !== null && picked.length > left

  const submit = async () => {
    if (!picked.length || over || saving) return
    setSaving(true)
    try {
      const r = await trainingService.enrol(cohort._id, picked.map((m) => m._id))
      showToast.success(
        `${r.enrolled} ${r.enrolled === 1 ? 'person' : 'people'} added${r.skipped ? `, ${r.skipped} already in the cohort` : ''}`,
      )
      onDone()
    } catch (err) {
      showToast.error(errorOf(err, 'Could not add them'))
      setSaving(false)
    }
  }

  return (
    <Sheet
      title="Add people"
      hint={left === null ? cohort.name : `${cohort.name} · ${left} ${left === 1 ? 'place' : 'places'} left`}
      onClose={onClose}
      onSubmit={submit}
      footer={
        <>
          {over && <p className="mr-auto self-center text-xs text-red-500">Only {left} {left === 1 ? 'place' : 'places'} left</p>}
          <button type="button" onClick={onClose} className={quietButton}>Cancel</button>
          <button type="submit" disabled={!picked.length || over || saving} className={primaryButton}>
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Add {picked.length || ''} {picked.length === 1 ? 'person' : 'people'}
          </button>
        </>
      }
    >
      <MemberSearch campusId={cohort.branch} exclude={picked.map((m) => m._id)} onPick={(m) => setPicked((p) => [...p, m])} />
      {picked.length === 0 ? (
        <p className="text-xs text-gray-500 dark:text-gray-400">Search for members and pick everyone you want to add.</p>
      ) : (
        <div className="space-y-1.5">
          {picked.map((m) => (
            <div key={m._id} className="flex items-center gap-2 h-9 px-3 rounded-lg bg-[#F3FAF9] dark:bg-teal-900/10 border border-[#13A89E]/30">
              <Check className="w-3.5 h-3.5 text-[#13A89E] flex-shrink-0" />
              <p className="min-w-0 flex-1 text-sm text-gray-900 dark:text-white truncate">
                {m.firstName} {m.lastName}
                {(m.phone || m.email) && <span className="text-gray-500 dark:text-gray-400"> · {m.phone || m.email}</span>}
              </p>
              <button
                type="button"
                onClick={() => setPicked((p) => p.filter((x) => x._id !== m._id))}
                aria-label={`Remove ${m.firstName} ${m.lastName}`}
                className="text-gray-400 hover:text-red-500"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </Sheet>
  )
}

/** Add a class to the timetable, or change one. */
export function ClassSheet({
  cohort,
  item,
  onClose,
  onDone,
}: {
  cohort: Cohort
  item?: CohortClass
  onClose: () => void
  onDone: () => void
}) {
  const [title, setTitle] = useState(item?.title || `Class ${cohort.sessions.length + 1}`)
  const [date, setDate] = useState(inputDate(item?.date))
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    if (!title.trim() || !date || saving) return
    setSaving(true)
    try {
      const body = { title: title.trim(), date }
      if (item) await trainingService.updateClass(cohort._id, item._id, body)
      else await trainingService.addClass(cohort._id, body)
      showToast.success(item ? 'Class updated' : 'Class added')
      onDone()
    } catch (err) {
      showToast.error(errorOf(err, 'Could not save the class'))
      setSaving(false)
    }
  }

  return (
    <Sheet
      title={item ? 'Edit class' : 'Add a class'}
      hint={cohort.name}
      onClose={onClose}
      onSubmit={submit}
      footer={
        <>
          <button type="button" onClick={onClose} className={quietButton}>Cancel</button>
          <button type="submit" disabled={!title.trim() || !date || saving} className={primaryButton}>
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Save
          </button>
        </>
      }
    >
      <div>
        <label htmlFor="cl-title" className={fieldLabel}>What is it called</label>
        <input id="cl-title" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="e.g. Class 1: Why we serve" className={field} />
      </div>
      <div>
        <label htmlFor="cl-date" className={fieldLabel}>Date</label>
        <input id="cl-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={field} />
      </div>
    </Sheet>
  )
}

/** The register of one class: tick who was present. Everyone else is absent. */
export function RegisterSheet({
  cohort,
  item,
  canMark,
  onClose,
  onDone,
}: {
  cohort: Cohort
  item: CohortClass
  canMark: boolean
  onClose: () => void
  onDone: () => void
}) {
  const [people, setPeople] = useState<RegisterRow[] | null>(null)
  const [present, setPresent] = useState<Set<string>>(new Set())
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    trainingService
      .register(cohort._id, item._id)
      .then((r) => {
        setPeople(r.people)
        setPresent(new Set(r.people.filter((p) => p.present).map((p) => p._id)))
      })
      .catch((err) => {
        showToast.error(errorOf(err, 'Could not open the register'))
        onClose()
      })
  }, [cohort._id, item._id, onClose])

  const toggle = (id: string) =>
    setPresent((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const submit = async () => {
    if (!people || saving || !canMark) return
    setSaving(true)
    try {
      const r = await trainingService.saveRegister(cohort._id, item._id, [...present])
      showToast.success(`Register saved: ${r.presentCount} present`)
      onDone()
    } catch (err) {
      showToast.error(errorOf(err, 'Could not save the register'))
      setSaving(false)
    }
  }

  const all = !!people?.length && present.size === people.length

  return (
    <Sheet
      wide
      title={item.title}
      hint={`${day(item.date)} · ${people ? `${present.size} of ${people.length} present` : 'Loading…'}`}
      onClose={onClose}
      onSubmit={submit}
      footer={
        <>
          <button type="button" onClick={onClose} className={quietButton}>{canMark ? 'Cancel' : 'Close'}</button>
          {canMark && (
            <button type="submit" disabled={!people?.length || saving} className={primaryButton}>
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Save register
            </button>
          )}
        </>
      }
    >
      {people === null ? (
        <div className="h-24 flex items-center justify-center text-gray-400">
          <Loader2 className="w-5 h-5 animate-spin" />
        </div>
      ) : people.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">Nobody is in this cohort yet.</p>
      ) : (
        <>
          {canMark && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPresent(all ? new Set() : new Set(people.map((p) => p._id)))}
                className="text-xs font-medium text-[#13A89E] hover:underline"
              >
                {all ? 'Clear all' : 'Mark everyone present'}
              </button>
            </div>
          )}
          <div className="rounded-lg border border-gray-100 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700 overflow-hidden">
            {people.map((p) => {
              const here = present.has(p._id)
              return (
                <button
                  key={p._id}
                  type="button"
                  role="switch"
                  aria-checked={here}
                  disabled={!canMark}
                  onClick={() => toggle(p._id)}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-gray-50 dark:hover:bg-gray-700/40 disabled:hover:bg-transparent"
                >
                  <span className="min-w-0 text-sm text-gray-900 dark:text-white truncate">
                    {p.firstName} {p.lastName}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 h-6 px-2.5 rounded-full text-[11px] font-semibold flex-shrink-0 ${
                      here
                        ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
                    }`}
                  >
                    {here ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                    {here ? 'Present' : 'Absent'}
                  </span>
                </button>
              )
            })}
          </div>
        </>
      )}
    </Sheet>
  )
}
