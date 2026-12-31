import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CalendarDays, ChevronRight, GraduationCap, Link2, MapPin, Plus, UserCheck, UserPlus, Users } from 'lucide-react'
import Layout from '@/components/Layout'
import { card, EmptyState, ListSkeleton, primaryButton, quietButton, StatCards } from '@/components/ui/Kit'
import { ListFooter, SearchBox, Segmented, usePaging } from '@/components/ui/Listing'
import { useAuth } from '@/contexts/AuthContext-unified'
import { useCampus } from '@/hooks/useCampus'
import {
  nameOf,
  trainingService,
  type Cohort,
  type Trainee,
  type TraineeStatus,
  type TrainingSummary,
} from '@/services/workers-training'
import { showToast } from '@/utils/toast'
import CohortSheet from './CohortSheet'
import PersonSheet from './PersonSheet'
import { attendanceOf, Initials, places, programme, span, STAGES, STATUSES, Tag } from './parts'

type Tab = 'cohorts' | 'people' | 'unplaced'
const TABS: Tab[] = ['cohorts', 'people', 'unplaced']

export default function WorkersTraining() {
  const campus = useCampus()
  const { campusId, campusName } = campus
  const { hasPermission } = useAuth()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = (TABS.includes(params.get('tab') as Tab) ? params.get('tab') : 'cohorts') as Tab
  const setTab = (t: Tab) => setParams(t === 'cohorts' ? {} : { tab: t }, { replace: true })

  const [summary, setSummary] = useState<TrainingSummary | null>(null)
  const [version, setVersion] = useState(0)
  const [adding, setAdding] = useState(false)

  const canCreate = hasPermission('workers-training:create-cohort')
  const canSeePeople = hasPermission('workers-training:view-trainees')
  const refresh = useCallback(() => setVersion((v) => v + 1), [])

  useEffect(() => {
    if (!campusId) return
    let cancelled = false
    trainingService.summary(campusId).then((s) => !cancelled && setSummary(s)).catch(() => {})
    return () => {
      cancelled = true
    }
  }, [campusId, version])

  useEffect(() => setSummary(null), [campusId])

  const copyLink = async () => {
    const slug = campus.options.find((b) => b._id === campusId)?.slug
    const url = `${window.location.origin}/workers-training-registration${slug ? `?campus=${slug}` : ''}`
    try {
      await navigator.clipboard.writeText(url)
      showToast.success('Sign-up link copied')
    } catch {
      window.prompt('Copy the sign-up link', url)
    }
  }

  const tabs: { key: Tab; label: string; icon: typeof Users; count?: number }[] = [
    { key: 'cohorts', label: 'Cohorts', icon: GraduationCap },
    ...(canSeePeople
      ? [
          { key: 'people' as Tab, label: 'People', icon: Users },
          { key: 'unplaced' as Tab, label: 'Awaiting a unit', icon: UserCheck, count: summary?.unplaced },
        ]
      : []),
  ]

  return (
    <Layout title="Workers Training" subtitle="Train people to serve, then place them in a unit">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg overflow-x-auto max-w-full">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-md transition-all whitespace-nowrap ${
                  tab === t.key
                    ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                }`}
              >
                <t.icon className="w-4 h-4" />
                {t.label}
                {!!t.count && <span className="text-xs tabular-nums opacity-60">{t.count}</span>}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {campus.canPick && campus.options.length > 0 && (
              <label className="relative inline-flex items-center">
                <MapPin className="absolute left-2.5 w-3.5 h-3.5 text-[#13A89E] pointer-events-none" />
                <select
                  value={campusId}
                  onChange={(e) => campus.setCampusId(e.target.value)}
                  aria-label="Campus"
                  className="h-9 pl-8 pr-7 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-medium text-gray-700 dark:text-gray-200 outline-none focus:border-[#13A89E]"
                >
                  {campus.options.map((b) => (
                    <option key={b._id} value={b._id}>{b.name}</option>
                  ))}
                </select>
              </label>
            )}
            <button type="button" onClick={copyLink} className={quietButton}>
              <Link2 className="w-4 h-4" />
              Copy sign-up link
            </button>
            {canCreate && (
              <button type="button" onClick={() => setAdding(true)} className={primaryButton}>
                <Plus className="w-4 h-4" />
                New cohort
              </button>
            )}
          </div>
        </div>

        <StatCards
          stats={[
            {
              label: 'Running',
              hint: summary?.open ? `${summary.open} open` : undefined,
              value: summary ? summary.running.toLocaleString() : '–',
              icon: GraduationCap,
            },
            {
              label: 'In training',
              hint: summary?.unlinked ? `${summary.unlinked} not linked` : undefined,
              value: summary ? summary.inTraining.toLocaleString() : '–',
              icon: Users,
            },
            { label: 'Completed',
              hint: 'this year', value: summary ? summary.completedThisYear.toLocaleString() : '–', icon: UserCheck },
            { label: 'Awaiting a unit', value: summary ? summary.unplaced.toLocaleString() : '–', icon: UserPlus },
          ]}
        />

        {!campusId ? (
          <ListSkeleton />
        ) : tab === 'cohorts' ? (
          <CohortsTab key={campusId} campusId={campusId} campusName={campusName} version={version} canCreate={canCreate} onAdd={() => setAdding(true)} />
        ) : (
          <PeopleTab key={`${tab}-${campusId}`} campusId={campusId} unplaced={tab === 'unplaced'} version={version} onChanged={refresh} />
        )}
      </div>

      {adding && (
        <CohortSheet
          campusId={campusId}
          onClose={() => setAdding(false)}
          onSaved={(c) => {
            setAdding(false)
            refresh()
            navigate(`/workers-training/cohorts/${c._id}`)
          }}
        />
      )}
    </Layout>
  )
}

// ─── Cohorts ────────────────────────────────────────────────

function CohortsTab({
  campusId,
  campusName,
  version,
  canCreate,
  onAdd,
}: {
  campusId: string
  campusName: string
  version: number
  canCreate: boolean
  onAdd: () => void
}) {
  const navigate = useNavigate()
  const [show, setShow] = useState<'current' | 'past'>('current')
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [cohorts, setCohorts] = useState<Cohort[] | null>(null)
  const [total, setTotal] = useState(0)
  const paging = usePaging(total, `${show}|${search}`)

  useEffect(() => {
    const t = setTimeout(() => setSearch(query.trim()), 300)
    return () => clearTimeout(t)
  }, [query])

  useEffect(() => {
    let cancelled = false
    trainingService
      .cohorts(campusId, { show, search, page: paging.page, limit: paging.size })
      .then((r) => {
        if (cancelled) return
        setCohorts(r.data)
        setTotal(r.total)
      })
      .catch(() => !cancelled && setCohorts([]))
    return () => {
      cancelled = true
    }
  }, [campusId, show, search, paging.page, paging.size, version])

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          label="Show"
          value={show}
          onChange={setShow}
          options={[
            { key: 'current', label: 'Current' },
            { key: 'past', label: 'Finished' },
          ]}
        />
        <SearchBox value={query} onChange={setQuery} placeholder="Search by cohort name" />
      </div>

      {cohorts === null ? (
        <ListSkeleton />
      ) : cohorts.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title={search ? 'No cohort matches' : show === 'past' ? 'No finished cohorts yet' : 'No cohort is planned'}
          hint={
            search
              ? 'Try a different search.'
              : show === 'past'
                ? 'Cohorts move here once they finish or are cancelled.'
                : `Create a cohort to start training people at ${campusName || 'this campus'}.`
          }
          action={
            !search && show === 'current' && canCreate ? (
              <button type="button" onClick={onAdd} className={primaryButton}>
                <Plus className="w-4 h-4" />
                New cohort
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-2">
          {cohorts.map((c) => (
            <button
              key={c._id}
              type="button"
              onClick={() => navigate(`/workers-training/cohorts/${c._id}`)}
              className={`w-full flex items-center gap-3 p-3 text-left ${card} hover:border-[#13A89E]/30 hover:shadow-sm transition`}
            >
              <div className="w-10 h-10 rounded-xl bg-[#E7F4F2] dark:bg-teal-900/30 flex items-center justify-center flex-shrink-0">
                <GraduationCap className="w-5 h-5 text-[#13A89E]" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{c.name}</p>
                <p className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 truncate">
                  <span className="truncate">{programme(c.type)}</span>
                  <span className="hidden sm:inline-flex items-center gap-1 flex-shrink-0">
                    · <CalendarDays className="w-3 h-3" /> {span(c.startDate, c.endDate)}
                  </span>
                </p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-sm font-semibold text-gray-900 dark:text-white tabular-nums">
                  {places(c)} <span className="font-normal text-gray-400">{c.currentParticipants === 1 && !c.maxParticipants ? 'person' : 'people'}</span>
                </p>
                <Tag {...STAGES[c.status]} />
              </div>
              <ChevronRight className="w-4 h-4 text-gray-300 dark:text-gray-600 flex-shrink-0" />
            </button>
          ))}
          <ListFooter total={total} paging={paging} noun="Cohorts" />
        </div>
      )}
    </div>
  )
}

// ─── People, across cohorts ─────────────────────────────────

export function PersonRow({ trainee, showCohort, onOpen }: { trainee: Trainee; showCohort?: boolean; onOpen: () => void }) {
  const name = nameOf(trainee)
  const att = trainee.cohort ? attendanceOf(trainee, trainee.cohort.markedSessions, trainee.cohort.minimumAttendance) : null
  const second = trainee.assignedUnit
    ? `Placed in ${trainee.assignedUnit.name}`
    : showCohort
      ? trainee.cohort?.name
      : trainee.member
        ? trainee.member.phone || trainee.member.email
        : trainee.applicant?.phone
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`w-full flex items-center gap-3 p-3 text-left ${card} hover:border-[#13A89E]/30 hover:shadow-sm transition`}
    >
      <Initials name={name} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{name}</p>
          {!trainee.member && (
            <span className="flex-shrink-0 px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-900/20 text-[10px] font-medium text-amber-700 dark:text-amber-400">
              Not linked
            </span>
          )}
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{second || '—'}</p>
      </div>
      <div className="text-right flex-shrink-0">
        <Tag {...STATUSES[trainee.status]} />
        {att && (
          <p className={`text-[11px] tabular-nums ${att.ok === false && trainee.status === 'IN_PROGRESS' ? 'text-amber-600 dark:text-amber-400' : 'text-gray-400'}`}>
            {att.text}
          </p>
        )}
      </div>
      <ChevronRight className="w-4 h-4 text-gray-300 dark:text-gray-600 flex-shrink-0" />
    </button>
  )
}

function PeopleTab({
  campusId,
  unplaced,
  version,
  onChanged,
}: {
  campusId: string
  unplaced: boolean
  version: number
  onChanged: () => void
}) {
  const [status, setStatus] = useState<'all' | TraineeStatus | 'unlinked'>('all')
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [people, setPeople] = useState<Trainee[] | null>(null)
  const [total, setTotal] = useState(0)
  const [open, setOpen] = useState<string | null>(null)
  const paging = usePaging(total, `${status}|${search}`)

  useEffect(() => {
    const t = setTimeout(() => setSearch(query.trim()), 300)
    return () => clearTimeout(t)
  }, [query])

  useEffect(() => {
    let cancelled = false
    trainingService
      .trainees(campusId, {
        show: unplaced ? 'unplaced' : status === 'unlinked' ? 'unlinked' : undefined,
        status: unplaced || status === 'all' || status === 'unlinked' ? undefined : status,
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
  }, [campusId, unplaced, status, search, paging.page, paging.size, version])

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {!unplaced && (
          <Segmented
            label="Show"
            value={status}
            onChange={setStatus}
            options={[
              { key: 'all', label: 'All' },
              { key: 'REGISTERED', label: 'Signed up' },
              { key: 'IN_PROGRESS', label: 'In training' },
              { key: 'COMPLETED', label: 'Completed' },
              { key: 'DROPPED_OUT', label: 'Dropped out' },
              { key: 'unlinked', label: 'Not linked' },
            ]}
          />
        )}
        <SearchBox value={query} onChange={setQuery} placeholder="Search by name or email" />
      </div>

      {people === null ? (
        <ListSkeleton />
      ) : people.length === 0 ? (
        <EmptyState
          icon={unplaced ? UserCheck : Users}
          title={search ? 'Nobody matches' : unplaced ? 'Everyone who finished has a unit' : 'Nobody here yet'}
          hint={
            unplaced
              ? 'People who complete a training show here until they are placed in a unit.'
              : 'People are added from a cohort, or sign up through the public link.'
          }
        />
      ) : (
        <div className="space-y-2">
          {people.map((t) => (
            <PersonRow key={t._id} trainee={t} showCohort onOpen={() => setOpen(t._id)} />
          ))}
          <ListFooter total={total} paging={paging} noun="People" />
        </div>
      )}

      {open && (
        <PersonSheet
          id={open}
          campusId={campusId}
          onClose={() => setOpen(null)}
          onChanged={onChanged}
        />
      )}
    </div>
  )
}
