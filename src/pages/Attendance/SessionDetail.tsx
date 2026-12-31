import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  ArrowLeft,
  Check,
  Copy,
  Loader2,
  RefreshCw,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react'
import { serviceAttendanceService, ServiceType } from '@/services/service-attendance'
import type { AttendanceRecord } from '@/services/service-attendance'
import { membersService } from '@/services/members-unified'
import { ListFooter, SearchBox, Segmented, usePaging } from '@/components/ui/Listing'
import { useAuth } from '@/contexts/AuthContext-unified'
import { showToast } from '@/utils/toast'
import type { Member } from '@/types'
import {
  card,
  Chip,
  DateTile,
  EmptyState,
  ListSkeleton,
  longDate,
  primaryButton,
  quietButton,
  iconButton,
  serviceLabel,
} from './parts'

export interface Session {
  kind: 'service' | 'meeting'
  serviceDate: string
  serviceType: string
  serviceTitle: string | null
  groupId: string | null
  groupName: string | null
  groupType: string | null
  totalPresent: number
  totalAbsent: number
  total: number
  rate: number
}

type Show = 'all' | 'present' | 'absent'

const initials = (m: { firstName?: string; lastName?: string }) =>
  `${m.firstName?.[0] || ''}${m.lastName?.[0] || ''}`.toUpperCase() || '?'

/** One service: the QR code or manual check-in on the left, who came on the right. */
export default function SessionDetail({
  session,
  campusId,
  campusName,
  onBack,
}: {
  session: Session
  campusId: string
  campusName: string
  onBack: () => void
}) {
  const { hasPermission } = useAuth()
  const type = session.serviceType as ServiceType

  const [attendees, setAttendees] = useState<AttendanceRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState<'qr' | 'manual'>('qr')
  const [copied, setCopied] = useState(false)
  const [markingAbsent, setMarkingAbsent] = useState(false)

  const [memberQuery, setMemberQuery] = useState('')
  const [results, setResults] = useState<Member[]>([])
  const [searching, setSearching] = useState(false)
  const [checkingIn, setCheckingIn] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>()

  const [show, setShow] = useState<Show>('all')
  const [listQuery, setListQuery] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setAttendees(
        await serviceAttendanceService.getServiceAttendees(session.serviceDate, type, campusId || undefined),
      )
    } catch {
      setAttendees([])
    } finally {
      setLoading(false)
    }
  }, [session.serviceDate, type, campusId])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current)
    const q = memberQuery.trim()
    if (!q) {
      setResults([])
      return
    }
    timer.current = setTimeout(async () => {
      setSearching(true)
      try {
        const result = await membersService.getMembers({ search: q, limit: 10, page: 1 })
        setResults(result.items)
      } catch {
        setResults([])
      } finally {
        setSearching(false)
      }
    }, 300)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [memberQuery])

  const date = session.serviceDate.split('T')[0]
  const qrUrl = `${window.location.origin}/check-in?branch=${campusId}&date=${date}&type=${type}${
    session.serviceTitle ? `&title=${encodeURIComponent(session.serviceTitle)}` : ''
  }`

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(qrUrl)
      setCopied(true)
      showToast.success('Check-in link copied')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      showToast.error('Could not copy the link')
    }
  }

  const checkIn = async (member: Member) => {
    setCheckingIn(member._id)
    try {
      await serviceAttendanceService.checkIn({
        member: member._id,
        serviceDate: session.serviceDate,
        serviceType: type,
        checkInMethod: 'manual',
        branch: campusId || undefined,
      })
      showToast.success(`${member.firstName} ${member.lastName} checked in`)
      setMemberQuery('')
      load()
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Could not check this member in'
      if (String(msg).includes('already')) showToast.info(`${member.firstName} is already checked in`)
      else showToast.error(msg)
    } finally {
      setCheckingIn(null)
    }
  }

  const remove = async (id: string) => {
    if (!window.confirm('Remove this attendance record?')) return
    try {
      await serviceAttendanceService.deleteRecord(id)
      showToast.success('Record removed')
      load()
    } catch {
      showToast.error('Could not remove the record')
    }
  }

  const markAbsent = async () => {
    setMarkingAbsent(true)
    try {
      const result = await serviceAttendanceService.markAbsentees({
        serviceDate: session.serviceDate,
        serviceType: type,
        branch: campusId || undefined,
      })
      showToast.success(`${result.marked} members marked absent`)
      load()
    } catch (err: any) {
      showToast.error(err?.response?.data?.message || 'Could not mark absentees')
    } finally {
      setMarkingAbsent(false)
    }
  }

  const counts = useMemo(() => {
    const absent = attendees.filter((a) => a.status === 'absent').length
    return { all: attendees.length, present: attendees.length - absent, absent }
  }, [attendees])

  const checkedInIds = useMemo(
    () => new Set(attendees.map((a) => (typeof a.member === 'object' ? a.member?._id : a.member))),
    [attendees],
  )

  const visible = useMemo(() => {
    const q = listQuery.trim().toLowerCase()
    return attendees.filter((a) => {
      if (show === 'present' && a.status === 'absent') return false
      if (show === 'absent' && a.status !== 'absent') return false
      if (!q) return true
      const m: any = a.member || {}
      return `${m.firstName || ''} ${m.lastName || ''} ${m.email || ''}`.toLowerCase().includes(q)
    })
  }, [attendees, show, listQuery])

  const paging = usePaging(visible.length, `${show}|${listQuery}`)
  const title = session.serviceTitle || serviceLabel(type)

  return (
    <div className="space-y-4">
      <div className={`flex flex-wrap items-center gap-3 p-3.5 ${card}`}>
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to attendance"
          className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-[#13A89E]/40 hover:text-[#13A89E] transition flex-shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <DateTile date={session.serviceDate} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{title}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
            {longDate(session.serviceDate)}
            {session.serviceTitle ? ` · ${serviceLabel(type)}` : ''}
            {campusName ? ` · ${campusName}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <button type="button" onClick={load} aria-label="Refresh" className={iconButton}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {hasPermission('attendance:bulk-record') && (
            <button type="button" onClick={markAbsent} disabled={markingAbsent} className={quietButton}>
              {markingAbsent ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserX className="w-3.5 h-3.5" />}
              Mark the rest absent
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 items-start">
        <section className={`p-4 lg:col-span-2 ${card}`}>
          <Segmented
            label="How to check in"
            value={mode}
            onChange={setMode}
            options={[
              { key: 'qr', label: 'QR code' },
              { key: 'manual', label: 'Add by name' },
            ]}
          />

          {mode === 'qr' ? (
            <div className="mt-4 flex flex-col items-center text-center">
              <div className="p-3 bg-white rounded-xl border border-gray-100">
                <QRCodeSVG value={qrUrl} size={168} level="M" />
              </div>
              <p className="mt-3 text-xs text-gray-500 dark:text-gray-400 max-w-[260px]">
                Members scan this with their phone camera and enter their email or phone number.
              </p>
              <button type="button" onClick={copyLink} className={`${quietButton} mt-3`}>
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy check-in link'}
              </button>
            </div>
          ) : (
            <div className="mt-4">
              <SearchBox value={memberQuery} onChange={setMemberQuery} placeholder="Search a member by name" />
              <div className="mt-2 space-y-1.5">
                {searching && (
                  <p className="flex items-center gap-2 py-2 text-xs text-gray-500">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#13A89E]" />
                    Searching
                  </p>
                )}
                {!searching && memberQuery.trim() && results.length === 0 && (
                  <p className="py-2 text-xs text-gray-500">No member matches "{memberQuery.trim()}".</p>
                )}
                {!memberQuery.trim() && (
                  <p className="py-2 text-xs text-gray-500 dark:text-gray-400">
                    Type a name, then tap Check in beside the right person.
                  </p>
                )}
                {results.map((m) => {
                  const done = checkedInIds.has(m._id)
                  return (
                    <div
                      key={m._id}
                      className="flex items-center gap-2.5 p-2 rounded-lg border border-gray-100 dark:border-gray-700"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#E7F4F2] dark:bg-[#13A89E]/10 text-[#13A89E] text-[11px] font-bold flex items-center justify-center flex-shrink-0">
                        {initials(m)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                          {m.firstName} {m.lastName}
                        </p>
                        <p className="text-[11px] text-gray-500 truncate">{(m as any).email || (m as any).phone || ''}</p>
                      </div>
                      {done ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                          <Check className="w-3.5 h-3.5" />
                          In
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => checkIn(m)}
                          disabled={checkingIn === m._id}
                          className={`${primaryButton} h-8 px-2.5`}
                        >
                          {checkingIn === m._id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Check in'}
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </section>

        <section className="lg:col-span-3 space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              label="Show"
              value={show}
              onChange={setShow}
              options={[
                { key: 'all', label: 'All', count: counts.all },
                { key: 'present', label: 'Present', count: counts.present },
                { key: 'absent', label: 'Absent', count: counts.absent },
              ]}
            />
            <SearchBox value={listQuery} onChange={setListQuery} placeholder="Search this list" />
          </div>

          {loading && attendees.length === 0 ? (
            <ListSkeleton rows={4} />
          ) : attendees.length === 0 ? (
            <EmptyState
              icon={UserCheck}
              title="No one checked in yet"
              hint="Share the QR code or add people by name."
            />
          ) : visible.length === 0 ? (
            <EmptyState icon={Users} title="No one matches" hint="Try a different filter or search." />
          ) : (
            <>
              {visible.slice(paging.start, paging.end).map((a) => {
                const m: any = a.member || {}
                return (
                  <div key={a._id} className={`flex items-center gap-3 p-3 ${card}`}>
                    <div
                      className={`w-9 h-9 rounded-lg text-xs font-bold flex items-center justify-center flex-shrink-0 ${
                        a.status === 'absent'
                          ? 'bg-gray-100 dark:bg-gray-700 text-gray-400'
                          : 'bg-[#E7F4F2] dark:bg-[#13A89E]/10 text-[#13A89E]'
                      }`}
                    >
                      {initials(m)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {m.firstName} {m.lastName}
                      </p>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                        {a.status === 'absent'
                          ? 'Did not attend'
                          : a.checkInTime
                            ? `Checked in at ${new Date(a.checkInTime).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`
                            : 'Checked in'}
                      </p>
                    </div>
                    {a.status === 'absent' && <Chip>Absent</Chip>}
                    {a.status !== 'absent' && <Chip>{a.checkInMethod === 'qr' ? 'QR' : 'Manual'}</Chip>}
                    <button
                      type="button"
                      onClick={() => remove(a._id)}
                      aria-label={`Remove ${m.firstName || 'record'}`}
                      className="p-1.5 rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition flex-shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )
              })}
              <ListFooter total={visible.length} paging={paging} noun="People" />
            </>
          )}
        </section>
      </div>
    </div>
  )
}
