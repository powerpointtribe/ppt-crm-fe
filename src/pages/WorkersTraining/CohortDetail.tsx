import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarDays,
  CalendarPlus,
  Check,
  ClipboardCheck,
  GraduationCap,
  Pencil,
  Play,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react'
import Layout from '@/components/Layout'
import { card, Chip, EmptyState, iconButton, ListSkeleton, naira, primaryButton, quietButton } from '@/components/ui/Kit'
import { ListFooter, SearchBox, Segmented, usePaging } from '@/components/ui/Listing'
import { useAuth } from '@/contexts/AuthContext-unified'
import {
  trainingService,
  type Cohort,
  type CohortClass,
  type CohortStage,
  type Trainee,
  type TraineeStatus,
} from '@/services/workers-training'
import { showToast } from '@/utils/toast'
import CohortSheet from './CohortSheet'
import { ClassSheet, EnrolSheet, RegisterSheet } from './CohortSheets'
import PersonSheet from './PersonSheet'
import { PersonRow } from './WorkersTraining'
import { day, errorOf, places, programme, span, STAGES, Tag } from './parts'

/** The one obvious next step for a cohort at each stage, and the quieter ones. */
const STEPS: Partial<Record<CohortStage, { main?: [CohortStage, string]; more: [CohortStage, string][] }>> = {
  PLANNING: { main: ['REGISTRATION_OPEN', 'Open sign-up'], more: [['IN_PROGRESS', 'Start training'], ['CANCELLED', 'Cancel cohort']] },
  REGISTRATION_OPEN: { main: ['IN_PROGRESS', 'Start training'], more: [['REGISTRATION_CLOSED', 'Close sign-up'], ['CANCELLED', 'Cancel cohort']] },
  REGISTRATION_CLOSED: { main: ['IN_PROGRESS', 'Start training'], more: [['REGISTRATION_OPEN', 'Reopen sign-up'], ['CANCELLED', 'Cancel cohort']] },
  IN_PROGRESS: { main: ['COMPLETED', 'Finish cohort'], more: [['CANCELLED', 'Cancel cohort']] },
  COMPLETED: { more: [['IN_PROGRESS', 'Reopen cohort']] },
  CANCELLED: { more: [['PLANNING', 'Bring back']] },
  POSTPONED: { more: [['PLANNING', 'Bring back']] },
}

type View = 'people' | 'classes'

export default function CohortDetail() {
  const { cohortId = '' } = useParams()
  const navigate = useNavigate()
  const { hasPermission } = useAuth()
  const [cohort, setCohort] = useState<Cohort | null>(null)
  const [missing, setMissing] = useState(false)
  const [version, setVersion] = useState(0)
  const [view, setView] = useState<View>('people')
  const [editing, setEditing] = useState(false)
  const [enrolling, setEnrolling] = useState(false)
  const [classSheet, setClassSheet] = useState<CohortClass | 'new' | null>(null)
  const [marking, setMarking] = useState<CohortClass | null>(null)
  const [busy, setBusy] = useState(false)

  const canEdit = hasPermission('workers-training:update-cohort')
  const canStage = hasPermission('workers-training:update-cohort-status')
  const canDelete = hasPermission('workers-training:delete-cohort')
  const canEnrol = hasPermission('workers-training:create-trainee')
  const canMark = hasPermission('workers-training:record-attendance')
  const canComplete = hasPermission('workers-training:update-trainee-status')
  const canSeePeople = hasPermission('workers-training:view-trainees')

  const changed = useCallback(() => setVersion((v) => v + 1), [])

  useEffect(() => {
    let cancelled = false
    trainingService
      .cohort(cohortId)
      .then((c) => !cancelled && setCohort(c))
      .catch(() => !cancelled && setMissing(true))
    return () => {
      cancelled = true
    }
  }, [cohortId, version])

  const back = () => navigate('/workers-training')

  if (missing) {
    return (
      <Layout title="Workers Training">
        <EmptyState
          icon={GraduationCap}
          title="Cohort not found"
          hint="It may have been removed, or it belongs to another campus."
          action={<button type="button" onClick={back} className={quietButton}>Back to Workers Training</button>}
        />
      </Layout>
    )
  }
  if (!cohort) {
    return (
      <Layout title="Workers Training">
        <ListSkeleton rows={3} />
      </Layout>
    )
  }

  const over = cohort.status === 'COMPLETED' || cohort.status === 'CANCELLED'
  const steps = STEPS[cohort.status] || { more: [] }
  const ready = cohort.readyToComplete || 0

  const move = async (to: CohortStage, label: string) => {
    if (busy) return
    if (to === 'CANCELLED' && !window.confirm(`Cancel ${cohort.name}? You can bring it back later.`)) return
    if (to === 'COMPLETED' && (cohort.people?.IN_PROGRESS || 0) > 0) {
      const n = cohort.people!.IN_PROGRESS!
      if (!window.confirm(`${n} ${n === 1 ? 'person is' : 'people are'} still in training and will stay that way. Finish the cohort anyway?`)) return
    }
    setBusy(true)
    try {
      await trainingService.setStage(cohort._id, to)
      showToast.success(`${label}: done`)
      changed()
    } catch (err) {
      showToast.error(errorOf(err, 'Could not change the stage'))
    } finally {
      setBusy(false)
    }
  }

  const completeReady = async () => {
    if (busy) return
    if (!window.confirm(`Mark ${ready} ${ready === 1 ? 'person' : 'people'} as completed? They attended at least ${cohort.minimumAttendance}% of the classes marked so far.`)) return
    setBusy(true)
    try {
      const r = await trainingService.completeQualified(cohort._id)
      showToast.success(`${r.completed} completed${r.stillInTraining ? `, ${r.stillInTraining} still in training` : ''}`)
      changed()
    } catch (err) {
      showToast.error(errorOf(err, 'Could not complete them'))
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!window.confirm(`Remove ${cohort.name}? A cohort that had people in it is archived, not deleted.`)) return
    try {
      const { archived } = await trainingService.removeCohort(cohort._id)
      showToast.success(archived ? 'Cohort archived' : 'Cohort deleted')
      back()
    } catch (err) {
      showToast.error(errorOf(err, 'Could not remove the cohort'))
    }
  }

  const removeClass = async (c: CohortClass) => {
    if (!window.confirm(`Delete "${c.title}"?${c.markedAt ? ' Its register is deleted too.' : ''}`)) return
    try {
      await trainingService.removeClass(cohort._id, c._id)
      showToast.success('Class deleted')
      changed()
    } catch (err) {
      showToast.error(errorOf(err, 'Could not delete the class'))
    }
  }

  const facts: [string, string | undefined][] = [
    ['Dates', span(cohort.startDate, cohort.endDate)],
    ['Meets', [cohort.meetingDays, cohort.meetingTime].filter(Boolean).join(', ') || undefined],
    ['Venue', cohort.venue],
    ['Fee', cohort.cost ? naira(cohort.cost) : 'Free'],
    ['Pass mark', `${cohort.minimumAttendance}% of classes`],
    ['Sign-up closes', cohort.registrationEndDate ? day(cohort.registrationEndDate) : undefined],
    ['Reference', cohort.code],
  ]

  return (
    <Layout title={cohort.name} subtitle={programme(cohort.type)}>
      <div className="space-y-4">
        <div className={`p-4 ${card}`}>
          <div className="flex flex-wrap items-start gap-3">
            <button type="button" onClick={back} aria-label="Back to Workers Training" className={iconButton}>
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0 flex-1 basis-56">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-gray-900 dark:text-white">{cohort.name}</h2>
                <Tag {...STAGES[cohort.status]} />
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400">{programme(cohort.type)}</p>
              <div className="mt-3 flex flex-wrap items-end gap-x-6 gap-y-2">
                <div>
                  <p className="text-2xl font-semibold text-gray-900 dark:text-white tabular-nums leading-tight">
                    {places(cohort)} <span className="text-sm font-normal text-gray-400">{cohort.maxParticipants ? 'places taken' : 'people'}</span>
                  </p>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    {cohort.people?.COMPLETED || 0} completed
                    {cohort.unplaced ? ` · ${cohort.unplaced} awaiting a unit` : ''}
                    {cohort.unlinked ? ` · ${cohort.unlinked} not linked` : ''}
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-semibold text-gray-900 dark:text-white tabular-nums leading-tight">
                    {cohort.markedSessions || 0} <span className="text-sm font-normal text-gray-400">of {cohort.sessions.length} classes held</span>
                  </p>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    {cohort.markedSessions
                      ? `Attend ${cohort.classesNeeded} of ${cohort.markedSessions} so far to pass`
                      : 'No register marked yet'}
                  </p>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 ml-auto">
              {canStage && steps.main && (
                <button type="button" disabled={busy} onClick={() => move(...steps.main!)} className={primaryButton}>
                  {steps.main[0] === 'COMPLETED' ? <Check className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {steps.main[1]}
                </button>
              )}
              {canStage && steps.more.length > 0 && (
                <select
                  value=""
                  disabled={busy}
                  aria-label="More stage changes"
                  onChange={(e) => {
                    const step = steps.more.find(([to]) => to === e.target.value)
                    if (step) move(...step)
                  }}
                  className="h-9 pl-2.5 pr-7 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-medium text-gray-600 dark:text-gray-300 outline-none focus:border-[#13A89E]"
                >
                  <option value="">More…</option>
                  {steps.more.map(([to, label]) => (
                    <option key={to} value={to}>{label}</option>
                  ))}
                </select>
              )}
              {canEdit && (
                <button type="button" onClick={() => setEditing(true)} aria-label="Edit cohort" className={iconButton}>
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              )}
              {canDelete && (
                <button type="button" onClick={remove} aria-label="Remove cohort" className={`${iconButton} hover:text-red-500 hover:border-red-200`}>
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {cohort.description && <p className="mt-3 text-sm text-gray-600 dark:text-gray-300 whitespace-pre-line">{cohort.description}</p>}
          <dl className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2">
            {facts
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k} className="min-w-0">
                  <dt className="text-[11px] text-gray-400">{k}</dt>
                  <dd className="text-sm text-gray-900 dark:text-white break-words">{v}</dd>
                </div>
              ))}
          </dl>
        </div>

        {ready > 0 && canComplete && cohort.status === 'IN_PROGRESS' && (
          <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-[#F3FAF9] dark:bg-teal-900/10 border border-[#13A89E]/20">
            <UserCheck className="w-4 h-4 text-[#13A89E] flex-shrink-0" />
            <p className="min-w-0 flex-1 basis-48 text-sm text-gray-700 dark:text-gray-200">
              {ready} {ready === 1 ? 'person has' : 'people have'} attended enough classes to complete.
            </p>
            <button type="button" disabled={busy} onClick={completeReady} className={primaryButton}>
              Mark {ready} as completed
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Segmented
            label="View"
            value={view}
            onChange={setView}
            options={[
              { key: 'people', label: 'People', count: cohort.currentParticipants },
              { key: 'classes', label: 'Classes', count: cohort.sessions.length },
            ]}
          />
          {view === 'people' && canEnrol && !over && (
            <button type="button" onClick={() => setEnrolling(true)} className={quietButton}>
              <UserPlus className="w-3.5 h-3.5" />
              Add people
            </button>
          )}
          {view === 'classes' && canEdit && !over && (
            <button type="button" onClick={() => setClassSheet('new')} className={quietButton}>
              <CalendarPlus className="w-3.5 h-3.5" />
              Add a class
            </button>
          )}
        </div>

        {view === 'people' ? (
          canSeePeople ? (
            <CohortPeople cohort={cohort} version={version} onChanged={changed} />
          ) : (
            <EmptyState icon={Users} title="You cannot see who is in this cohort" hint="Ask an admin for access to trainees." />
          )
        ) : cohort.sessions.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No classes on the timetable"
            hint="Add each class, then mark its register on the day. Attendance decides who completes."
            action={
              canEdit && !over ? (
                <button type="button" onClick={() => setClassSheet('new')} className={primaryButton}>
                  <CalendarPlus className="w-4 h-4" />
                  Add a class
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="space-y-2">
            {cohort.sessions.map((c) => (
              <div key={c._id} className={`flex flex-wrap items-center gap-3 p-3 ${card}`}>
                <div className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-gray-700/50 flex flex-col items-center justify-center flex-shrink-0 leading-none">
                  <span className="text-[10px] uppercase text-gray-400">{new Date(c.date).toLocaleDateString('en-GB', { month: 'short' })}</span>
                  <span className="text-sm font-semibold text-gray-900 dark:text-white tabular-nums">{new Date(c.date).getDate()}</span>
                </div>
                <div className="min-w-0 flex-1 basis-40">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{c.title}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {c.markedAt ? `${c.presentCount ?? 0} present` : 'Register not marked'}
                  </p>
                </div>
                {!c.markedAt && <Chip>Not marked</Chip>}
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => setMarking(c)} className={c.markedAt || !canMark ? quietButton : primaryButton}>
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    {!canMark ? 'View register' : c.markedAt ? 'Edit register' : 'Mark register'}
                  </button>
                  {canEdit && (
                    <>
                      <button type="button" onClick={() => setClassSheet(c)} aria-label={`Edit ${c.title}`} className={iconButton}>
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => removeClass(c)} aria-label={`Delete ${c.title}`} className={`${iconButton} hover:text-red-500 hover:border-red-200`}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {editing && (
        <CohortSheet
          campusId={cohort.branch}
          cohort={cohort}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false)
            changed()
          }}
        />
      )}
      {enrolling && (
        <EnrolSheet
          cohort={cohort}
          onClose={() => setEnrolling(false)}
          onDone={() => {
            setEnrolling(false)
            changed()
          }}
        />
      )}
      {classSheet && (
        <ClassSheet
          cohort={cohort}
          item={classSheet === 'new' ? undefined : classSheet}
          onClose={() => setClassSheet(null)}
          onDone={() => {
            setClassSheet(null)
            changed()
          }}
        />
      )}
      {marking && (
        <RegisterSheet
          cohort={cohort}
          item={marking}
          canMark={canMark}
          onClose={() => setMarking(null)}
          onDone={() => {
            setMarking(null)
            changed()
          }}
        />
      )}
    </Layout>
  )
}

function CohortPeople({ cohort, version, onChanged }: { cohort: Cohort; version: number; onChanged: () => void }) {
  const [status, setStatus] = useState<'all' | TraineeStatus | 'unlinked' | 'unplaced'>('all')
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [people, setPeople] = useState<Trainee[] | null>(null)
  const [total, setTotal] = useState(0)
  const [open, setOpen] = useState<string | null>(null)
  const paging = usePaging(total, `${cohort._id}|${status}|${search}`)

  useEffect(() => {
    const t = setTimeout(() => setSearch(query.trim()), 300)
    return () => clearTimeout(t)
  }, [query])

  useEffect(() => {
    let cancelled = false
    const special = status === 'unlinked' || status === 'unplaced'
    trainingService
      .trainees(cohort.branch, {
        cohort: cohort._id,
        show: special ? status : undefined,
        status: special || status === 'all' ? undefined : status,
        search,
        page: paging.page,
        limit: paging.size,
      })
      .then((r) => {
        if (cancelled) return
        setPeople(r.data)
        setTotal(r.total)
      })
      .catch(() => !cancelled && setPeople([]))
    return () => {
      cancelled = true
    }
  }, [cohort._id, cohort.branch, status, search, paging.page, paging.size, version])

  const n = cohort.people || {}
  const filtered = status !== 'all' || !!search

  return (
    <div className="space-y-3">
      {(cohort.currentParticipants > 0 || filtered) && (
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            label="Show"
            value={status}
            onChange={setStatus}
            options={[
              { key: 'all', label: 'All' },
              { key: 'IN_PROGRESS', label: 'In training', count: n.IN_PROGRESS },
              { key: 'COMPLETED', label: 'Completed', count: n.COMPLETED },
              { key: 'unplaced', label: 'Awaiting a unit', count: cohort.unplaced || undefined },
              { key: 'unlinked', label: 'Not linked', count: cohort.unlinked || undefined },
              { key: 'DROPPED_OUT', label: 'Dropped out', count: n.DROPPED_OUT },
            ]}
          />
          <SearchBox value={query} onChange={setQuery} placeholder="Search by name or email" />
        </div>
      )}
      {people === null ? (
        <ListSkeleton rows={3} />
      ) : people.length === 0 ? (
        <EmptyState
          icon={Users}
          title={filtered ? 'Nobody matches' : 'Nobody in this cohort yet'}
          hint={filtered ? 'Try a different filter or search.' : 'Add members yourself, or open sign-up and share the public link.'}
        />
      ) : (
        <div className="space-y-2">
          {people.map((t) => (
            <PersonRow key={t._id} trainee={t} onOpen={() => setOpen(t._id)} />
          ))}
          <ListFooter total={total} paging={paging} noun="People" />
        </div>
      )}
      {open && <PersonSheet id={open} campusId={cohort.branch} onClose={() => setOpen(null)} onChanged={onChanged} />}
    </div>
  )
}
