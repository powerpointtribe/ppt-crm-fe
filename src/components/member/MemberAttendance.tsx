import { useEffect, useMemo, useState } from 'react'
import { CalendarCheck, CalendarDays, CalendarX, Percent } from 'lucide-react'
import {
  serviceAttendanceService,
  SERVICE_TYPE_LABELS,
  type MemberAttendanceRecord,
} from '@/services/service-attendance'
import { ListFooter, Segmented, usePaging } from '@/components/ui/Listing'

type Range = '3' | '6' | '12'

const card = 'bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700'

const label = (type: string) =>
  SERVICE_TYPE_LABELS[type] || type.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

/** Monday of the week a date falls in, as yyyy-mm-dd (UTC). */
function weekOf(date: Date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() || 7) - 1))
  return d.toISOString().slice(0, 10)
}

const day = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(iso).toLocaleDateString('en-GB', { timeZone: 'UTC', ...opts })

/** A member's attendance: how often they came, week by week, and each record. */
export default function MemberAttendance({ memberId }: { memberId: string }) {
  const [range, setRange] = useState<Range>('3')
  const [records, setRecords] = useState<MemberAttendanceRecord[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    setRecords(null)
    setFailed(false)
    const since = new Date()
    since.setMonth(since.getMonth() - Number(range))
    serviceAttendanceService
      .getMemberHistory(memberId, { startDate: since.toISOString().slice(0, 10), limit: 200 })
      .then((r) => !cancelled && setRecords(r.data))
      .catch(() => {
        if (cancelled) return
        setRecords([])
        setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [memberId, range])

  const summary = useMemo(() => {
    const list = records || []
    const absent = list.filter((r) => r.status === 'absent').length
    const attended = list.length - absent
    return { attended, absent, rate: list.length ? Math.round((attended / list.length) * 100) : null }
  }, [records])

  // One column per week (or per month over a year), oldest first, empty ones included.
  const columns = useMemo(() => {
    const monthly = range === '12'
    const keyOf = (d: Date) => (monthly ? d.toISOString().slice(0, 7) + '-01' : weekOf(d))
    const cols = new Map<string, { key: string; attended: number; absent: number }>()
    const cursor = new Date()
    const steps = monthly ? 12 : range === '6' ? 26 : 13
    for (let i = 0; i < steps; i++) {
      const key = keyOf(cursor)
      cols.set(key, { key, attended: 0, absent: 0 })
      if (monthly) cursor.setUTCMonth(cursor.getUTCMonth() - 1, 1)
      else cursor.setUTCDate(cursor.getUTCDate() - 7)
    }
    for (const r of records || []) {
      const col = cols.get(keyOf(new Date(r.serviceDate)))
      if (!col) continue
      if (r.status === 'absent') col.absent++
      else col.attended++
    }
    return [...cols.values()].sort((a, b) => a.key.localeCompare(b.key))
  }, [records, range])

  const paging = usePaging(records?.length || 0, `${memberId}|${range}`)
  const max = Math.max(1, ...columns.map((c) => c.attended + c.absent))
  const every = columns.length > 14 ? 4 : columns.length > 12 ? 2 : 1

  const stats = [
    { label: 'Services marked', value: records ? records.length : '–', icon: CalendarDays },
    { label: 'Present', value: records ? summary.attended : '–', icon: CalendarCheck },
    { label: 'Absent', value: records ? summary.absent : '–', icon: CalendarX },
    { label: 'Attendance rate', value: summary.rate != null ? `${summary.rate}%` : '–', icon: Percent },
  ]

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-gray-500 dark:text-gray-400">Services and group meetings this member was marked for.</p>
        <Segmented
          label="Period"
          value={range}
          onChange={setRange}
          options={[
            { key: '3', label: '3 months' },
            { key: '6', label: '6 months' },
            { key: '12', label: '12 months' },
          ]}
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((st) => (
          <div key={st.label} className={`flex items-center gap-3 p-3.5 ${card}`}>
            <div className="w-11 h-11 rounded-xl bg-[#E7F4F2] dark:bg-[#13A89E]/10 flex items-center justify-center flex-shrink-0">
              <st.icon className="w-5 h-5 text-[#13A89E]" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-semibold text-gray-900 dark:text-white leading-tight tabular-nums">{st.value}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{st.label}</p>
            </div>
          </div>
        ))}
      </div>

      <section className={`p-4 ${card}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
            Attendance by {range === '12' ? 'month' : 'week'}
          </h3>
          <div className="flex items-center gap-3 text-[11px] text-gray-500 dark:text-gray-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#13A89E]" /> Present
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-gray-300 dark:bg-gray-600" /> Absent
            </span>
          </div>
        </div>

        {!records ? (
          <div className="mt-3 h-36 rounded-lg bg-gray-50 dark:bg-gray-700/40 animate-pulse" />
        ) : records.length === 0 ? (
          <p className="mt-3 h-36 flex items-center justify-center text-xs text-gray-400 text-center">
            {failed ? 'Could not load attendance for this member.' : 'No attendance recorded for this member in this period.'}
          </p>
        ) : (
          <div className="mt-3 flex items-end gap-1 sm:gap-1.5 h-36">
            {columns.map((c, i) => {
              const total = c.attended + c.absent
              const name =
                range === '12'
                  ? day(c.key, { month: 'short', year: 'numeric' })
                  : `Week of ${day(c.key, { day: 'numeric', month: 'short' })}`
              return (
                <div
                  key={c.key}
                  title={`${name}: present ${c.attended}, absent ${c.absent}`}
                  className="flex-1 min-w-0 h-full flex flex-col items-center justify-end gap-1"
                >
                  <span className="text-[10px] font-medium text-gray-500 dark:text-gray-400 tabular-nums leading-none h-2.5">
                    {total > 0 ? c.attended : ''}
                  </span>
                  <div
                    className="w-full max-w-[26px] flex flex-col justify-end rounded-t-md overflow-hidden"
                    style={{ height: `${total ? Math.max(8, (total / max) * 76) : 2}%` }}
                  >
                    {total === 0 ? (
                      <div className="h-full bg-gray-100 dark:bg-gray-700" />
                    ) : (
                      <>
                        {c.absent > 0 && <div className="bg-gray-300 dark:bg-gray-600" style={{ flexGrow: c.absent }} />}
                        {c.attended > 0 && <div className="bg-[#13A89E]" style={{ flexGrow: c.attended }} />}
                      </>
                    )}
                  </div>
                  <span className="text-[10px] text-gray-400 leading-none whitespace-nowrap h-2.5">
                    {(columns.length - 1 - i) % every === 0
                      ? day(c.key, range === '12' ? { month: 'short' } : { day: 'numeric', month: 'short' })
                      : ''}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {records && records.length > 0 && (
        <div className="space-y-2">
          {records.slice(paging.start, paging.end).map((r) => (
            <div key={r._id} className={`flex items-center gap-3 p-3 ${card}`}>
              <div
                className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center flex-shrink-0 ${
                  r.status === 'absent' ? 'bg-gray-100 dark:bg-gray-700/60' : 'bg-[#E7F4F2] dark:bg-[#13A89E]/10'
                }`}
              >
                <span className={`text-[9px] font-semibold uppercase leading-none ${r.status === 'absent' ? 'text-gray-500' : 'text-[#13A89E]'}`}>
                  {day(r.serviceDate, { month: 'short' })}
                </span>
                <span className={`text-sm font-bold leading-tight ${r.status === 'absent' ? 'text-gray-600 dark:text-gray-300' : 'text-[#0f7f78] dark:text-[#5fd0c7]'}`}>
                  {day(r.serviceDate, { day: 'numeric' })}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                  {r.serviceTitle || label(r.serviceType)}
                </p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                  {day(r.serviceDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                </p>
              </div>
              <span
                className={`text-xs font-semibold flex-shrink-0 ${
                  r.status === 'absent'
                    ? 'text-gray-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {r.status === 'absent' ? 'Absent' : 'Present'}
              </span>
            </div>
          ))}
          <ListFooter total={records.length} paging={paging} noun="Records" />
        </div>
      )}
    </div>
  )
}
