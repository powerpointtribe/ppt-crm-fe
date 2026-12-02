import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { apiService } from '@/services/api'
import { showToast } from '@/utils/toast'
import {
  Clock, CheckCircle2, XCircle, Eye, ExternalLink,
  ChevronLeft, ChevronRight, Loader2, UserCheck,
  X, Filter, Inbox
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Layout from '@/components/Layout'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import { SkeletonTable } from '@/components/ui/Skeleton'

interface Submission {
  _id: string
  firstName: string
  lastName: string
  email?: string
  phone?: string
  dateOfBirth?: string
  gender?: string
  maritalStatus?: string
  weddingAnniversary?: string
  occupation?: string
  profession?: string
  businessName?: string
  businessType?: string
  employer?: string
  workAddress?: string
  school?: string
  graduated?: boolean
  isBusinessPerson?: boolean
  isCreative?: boolean
  tags?: string[]
  businessSocials?: {
    instagram?: string
    facebook?: string
    twitter?: string
    website?: string
    email?: string
  }
  interests?: string[]
  skills?: string[]
  socialMedia?: {
    facebook?: string
    instagram?: string
    twitter?: string
    linkedin?: string
    tiktok?: string
  }
  district?: string
  unit?: string
  memberCategory?: string
  howLongAttending?: string
  previousChurch?: string
  address?: {
    street?: string
    city?: string
    state?: string
    country?: string
    lga?: string
    landmark?: string
  }
  emergencyContact?: {
    name?: string
    relationship?: string
    phone?: string
  }
  memberId?: string
  status: string
  matchedMember?: { _id: string; firstName: string; lastName: string; email?: string }
  processedBy?: { firstName: string; lastName: string }
  processedAt?: string
  createdAt: string
}

interface Stats {
  pending: number
  matched: number
  created: number
  dismissed: number
  total: number
}

const statusBadgeVariant: Record<string, 'warning' | 'success' | 'default' | 'secondary'> = {
  pending: 'warning',
  matched: 'success',
  created: 'default',
  dismissed: 'secondary',
}

const statusDisplayLabel: Record<string, string> = {
  pending: 'Pending',
  matched: 'Approved',
  created: 'Created',
  dismissed: 'Declined',
}

export default function ProfileSubmissions() {
  const navigate = useNavigate()
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [stats, setStats] = useState<Stats>({ pending: 0, matched: 0, created: 0, dismissed: 0, total: 0 })
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('pending')
  const [page, setPage] = useState(1)
  const [totalItems, setTotalItems] = useState(0)
  const [selected, setSelected] = useState<Submission | null>(null)
  const [processing, setProcessing] = useState(false)
  const [checked, setChecked] = useState<Set<string>>(new Set())
  const [bulkProcessing, setBulkProcessing] = useState(false)
  const limit = 15

  const fetchSubmissions = useCallback(async () => {
    setLoading(true)
    try {
      const res = await apiService.get<any>(
        '/members/profile-submissions',
        { params: { status: statusFilter || undefined, page, limit } },
      )
      const data = (res as any).data
      setSubmissions(data.items)
      setTotalItems(data.total)
    } catch {
      showToast.error('Failed to fetch submissions')
    } finally {
      setLoading(false)
    }
  }, [statusFilter, page])

  const fetchStats = useCallback(async () => {
    try {
      const res = await apiService.get<any>('/members/profile-submissions/stats')
      setStats((res as any).data)
    } catch { /* ignore */ }
  }, [])

  useEffect(() => { fetchSubmissions(); setChecked(new Set()) }, [fetchSubmissions])
  useEffect(() => { fetchStats() }, [fetchStats])

  const handleApprove = async (id: string) => {
    setProcessing(true)
    try {
      await apiService.post(`/members/profile-submissions/${id}/approve`)
      showToast.success('Submission approved — member updated')
      setSelected(null)
      fetchSubmissions()
      fetchStats()
    } catch (err: any) {
      showToast.error(err?.response?.data?.message || 'Failed to approve')
    } finally { setProcessing(false) }
  }

  const handleDismiss = async (id: string) => {
    setProcessing(true)
    try {
      await apiService.patch(`/members/profile-submissions/${id}/dismiss`)
      showToast.success('Submission declined')
      setSelected(null)
      fetchSubmissions()
      fetchStats()
    } catch (err: any) {
      showToast.error(err?.response?.data?.message || 'Failed to dismiss')
    } finally { setProcessing(false) }
  }

  const handleBulkApprove = async () => {
    if (checked.size === 0) return
    setBulkProcessing(true)
    try {
      await apiService.post('/members/profile-submissions/bulk-approve', { ids: Array.from(checked) })
      showToast.success(`${checked.size} submission(s) approved`)
      setChecked(new Set())
      fetchSubmissions()
      fetchStats()
    } catch (err: any) {
      showToast.error(err?.response?.data?.message || 'Bulk approve failed')
    } finally { setBulkProcessing(false) }
  }

  const toggleCheck = (id: string) => {
    setChecked((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const pendingSubmissions = submissions.filter((s) => s.status === 'pending')
  const allPendingChecked = pendingSubmissions.length > 0 && pendingSubmissions.every((s) => checked.has(s._id))

  const toggleAllPending = () => {
    if (allPendingChecked) {
      setChecked(new Set())
    } else {
      setChecked(new Set(pendingSubmissions.map((s) => s._id)))
    }
  }

  const totalPages = Math.ceil(totalItems / limit)

  const formatDate = (d?: string) => {
    if (!d) return '—'
    return new Date(d).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })
  }

  if (loading) {
    return (
      <Layout title="Profile Submissions" subtitle="Review member profile submissions">
        <SkeletonTable />
      </Layout>
    )
  }

  return (
    <Layout title="Profile Submissions" subtitle="Review and approve member profile updates">
      <div className="space-y-6 max-w-full overflow-hidden">
        {/* Stats Cards */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Pending', value: stats.pending, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-900/20' },
            { label: 'Approved', value: stats.matched, icon: UserCheck, color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-900/20' },
            { label: 'Declined', value: stats.dismissed, icon: XCircle, color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-900/20' },
          ].map((s) => (
            <Card key={s.label}>
              <div className="p-4">
                <div className="flex items-center gap-2 mb-1">
                  <s.icon size={16} className={s.color} />
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{s.label}</span>
                </div>
                <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              </div>
            </Card>
          ))}
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 flex-wrap">
          <Filter size={16} className="text-gray-400" />
          {[
            { value: '', label: 'All' },
            { value: 'pending', label: 'Pending' },
            { value: 'matched', label: 'Approved' },
            { value: 'dismissed', label: 'Declined' },
          ].map((s) => (
            <Button
              key={s.value}
              variant={statusFilter === s.value ? 'primary' : 'outline'}
              size="sm"
              onClick={() => { setStatusFilter(s.value); setPage(1) }}
            >
              {s.label}
            </Button>
          ))}
        </div>

        {/* Bulk action bar */}
        {checked.size > 0 && (
          <div className="flex items-center gap-3 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-xl px-4 py-3">
            <span className="text-sm font-medium text-indigo-700 dark:text-indigo-300">
              {checked.size} selected
            </span>
            <Button
              variant="primary"
              size="sm"
              onClick={handleBulkApprove}
              disabled={bulkProcessing}
            >
              {bulkProcessing ? <Loader2 size={14} className="animate-spin mr-1" /> : <CheckCircle2 size={14} className="mr-1" />}
              Approve All
            </Button>
            <Button variant="outline" size="sm" onClick={() => setChecked(new Set())}>
              Clear
            </Button>
          </div>
        )}

        {/* Table */}
        <Card>
          {submissions.length === 0 ? (
            <div className="text-center py-16">
              <Inbox size={40} className="mx-auto mb-3 text-gray-300 dark:text-gray-600" />
              <p className="text-sm text-gray-500 dark:text-gray-400">No submissions found</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-800/50 text-left">
                      <th className="px-4 py-3 w-10">
                        {pendingSubmissions.length > 0 && (
                          <input
                            type="checkbox"
                            checked={allPendingChecked}
                            onChange={toggleAllPending}
                            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                          />
                        )}
                      </th>
                      <th className="px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Name</th>
                      <th className="px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Email / Phone</th>
                      <th className="px-4 py-3 font-medium text-gray-500 dark:text-gray-400 hidden md:table-cell">District / Unit</th>
                      <th className="px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Status</th>
                      <th className="px-4 py-3 font-medium text-gray-500 dark:text-gray-400 hidden sm:table-cell">Submitted</th>
                      <th className="px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                    {submissions.map((sub) => (
                      <tr key={sub._id} className={`hover:bg-gray-50 dark:hover:bg-gray-800/30 transition ${checked.has(sub._id) ? 'bg-indigo-50/50 dark:bg-indigo-900/10' : ''}`}>
                        <td className="px-4 py-3">
                          {sub.status === 'pending' && (
                            <input
                              type="checkbox"
                              checked={checked.has(sub._id)}
                              onChange={() => toggleCheck(sub._id)}
                              className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                            />
                          )}
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">
                          {sub.memberId ? (
                            <button
                              className="hover:text-blue-600 dark:hover:text-blue-400 hover:underline text-left flex items-center gap-1"
                              onClick={() => navigate(`/members/${sub.memberId}`)}
                            >
                              {sub.firstName} {sub.lastName}
                              <ExternalLink size={12} className="text-gray-400" />
                            </button>
                          ) : (
                            <span>{sub.firstName} {sub.lastName}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-gray-600 dark:text-gray-300">
                          <div>{sub.email || '—'}</div>
                          {sub.phone && <div className="text-xs text-gray-400">{sub.phone}</div>}
                        </td>
                        <td className="px-4 py-3 text-gray-600 dark:text-gray-300 hidden md:table-cell">
                          <div>{sub.district || '—'}</div>
                          {sub.unit && <div className="text-xs text-gray-400">{sub.unit}</div>}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={statusBadgeVariant[sub.status] || 'default'}>
                            {statusDisplayLabel[sub.status] || sub.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-gray-500 dark:text-gray-400 text-xs hidden sm:table-cell">
                          {formatDate(sub.createdAt)}
                        </td>
                        <td className="px-4 py-3">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelected(sub)}
                          >
                            <Eye size={14} className="mr-1" /> View
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 dark:border-gray-700">
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {totalItems} total · Page {page} of {totalPages}
                  </span>
                  <div className="flex gap-1">
                    <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                      <ChevronLeft size={14} />
                    </Button>
                    <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                      <ChevronRight size={14} />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </Card>
      </div>

      {/* Detail Modal */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={() => setSelected(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-700 sticky top-0 bg-white dark:bg-gray-900 z-10 rounded-t-2xl">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                    {selected.firstName} {selected.lastName}
                  </h2>
                  <Badge variant={statusBadgeVariant[selected.status] || 'default'} className="mt-1">
                    {statusDisplayLabel[selected.status] || selected.status}
                  </Badge>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setSelected(null)}>
                  <X size={18} />
                </Button>
              </div>

              <div className="px-6 py-4 space-y-5">
                {/* Personal */}
                <DetailSection title="Personal Information">
                  <DetailRow label="Full Name" value={`${selected.firstName} ${selected.lastName}`} />
                  <DetailRow label="Email" value={selected.email} />
                  <DetailRow label="Phone" value={selected.phone} />
                  <DetailRow label="Date of Birth" value={formatDate(selected.dateOfBirth)} />
                  <DetailRow label="Gender" value={selected.gender} />
                  <DetailRow label="Marital Status" value={selected.maritalStatus} />
                  {selected.weddingAnniversary && <DetailRow label="Wedding Anniversary" value={selected.weddingAnniversary} />}
                </DetailSection>

                {/* Address */}
                {selected.address && (selected.address.street || selected.address.city || selected.address.state) && (
                  <DetailSection title="Address">
                    <DetailRow label="Street" value={selected.address.street} />
                    <DetailRow label="Landmark" value={selected.address.landmark} />
                    <DetailRow label="City" value={selected.address.city} />
                    <DetailRow label="LGA" value={selected.address.lga} />
                    <DetailRow label="State" value={selected.address.state} />
                    <DetailRow label="Country" value={selected.address.country} />
                  </DetailSection>
                )}

                {/* Education & Work */}
                {(selected.profession || selected.occupation || selected.employer || selected.businessName || selected.school) && (
                  <DetailSection title="Education & Work">
                    {selected.school && <DetailRow label="School" value={selected.school} />}
                    {selected.graduated !== undefined && selected.graduated !== null && <DetailRow label="Graduated" value={selected.graduated ? 'Yes' : 'No'} />}
                    <DetailRow label="Profession" value={selected.profession} />
                    <DetailRow label="Job Title" value={selected.occupation} />
                    <DetailRow label="Place of Work" value={selected.employer} />
                    <DetailRow label="Business Name" value={selected.businessName} />
                    <DetailRow label="Business Type" value={selected.businessType} />
                  </DetailSection>
                )}

                {/* Business Socials */}
                {selected.businessSocials && (selected.businessSocials.instagram || selected.businessSocials.facebook || selected.businessSocials.twitter || selected.businessSocials.website || selected.businessSocials.email) && (
                  <DetailSection title="Business Socials">
                    <DetailRow label="Instagram" value={selected.businessSocials.instagram} />
                    <DetailRow label="Facebook" value={selected.businessSocials.facebook} />
                    <DetailRow label="Twitter / X" value={selected.businessSocials.twitter} />
                    <DetailRow label="Website" value={selected.businessSocials.website} />
                    <DetailRow label="Business Email" value={selected.businessSocials.email} />
                  </DetailSection>
                )}

                {/* Directory */}
                {(selected.isBusinessPerson !== undefined || selected.isCreative !== undefined || selected.tags?.length) ? (
                  <DetailSection title="Directory">
                    {selected.isBusinessPerson !== undefined && selected.isBusinessPerson !== null && <DetailRow label="Business Person" value={selected.isBusinessPerson ? 'Yes' : 'No'} />}
                    {selected.isCreative !== undefined && selected.isCreative !== null && <DetailRow label="Creative" value={selected.isCreative ? 'Yes' : 'No'} />}
                    {selected.tags?.length ? (
                      <div className="col-span-2 mt-1">
                        <span className="text-xs text-gray-500 dark:text-gray-400">Tags</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {selected.tags.map((t, idx) => (
                            <Badge key={idx} variant="default">{t}</Badge>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </DetailSection>
                ) : null}

                {/* Church */}
                {(selected.district || selected.unit || selected.memberCategory) && (
                  <DetailSection title="Church Information">
                    <DetailRow label="Member Category" value={selected.memberCategory} />
                    <DetailRow label="District" value={selected.district} />
                    <DetailRow label="Unit" value={selected.unit} />
                    <DetailRow label="Attending Since" value={selected.howLongAttending} />
                    <DetailRow label="Previous Church" value={selected.previousChurch} />
                  </DetailSection>
                )}

                {/* Interests & Skills */}
                {(selected.interests?.length || selected.skills?.length) ? (
                  <DetailSection title="Interests & Skills">
                    {selected.interests?.length ? (
                      <div className="col-span-2 mb-2">
                        <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Interests</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {selected.interests.map((i, idx) => (
                            <Badge key={idx} variant="default">{i}</Badge>
                          ))}
                        </div>
                      </div>
                    ) : null}
                    {selected.skills?.length ? (
                      <div className="col-span-2">
                        <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Skills</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {selected.skills.map((s, idx) => (
                            <Badge key={idx} variant="success">{s}</Badge>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </DetailSection>
                ) : null}

                {/* Social Media */}
                {selected.socialMedia && (selected.socialMedia.facebook || selected.socialMedia.instagram || selected.socialMedia.twitter || selected.socialMedia.linkedin || selected.socialMedia.tiktok) && (
                  <DetailSection title="Social Media">
                    <DetailRow label="Facebook" value={selected.socialMedia.facebook} />
                    <DetailRow label="Instagram" value={selected.socialMedia.instagram} />
                    <DetailRow label="Twitter / X" value={selected.socialMedia.twitter} />
                    <DetailRow label="LinkedIn" value={selected.socialMedia.linkedin} />
                    <DetailRow label="TikTok" value={selected.socialMedia.tiktok} />
                  </DetailSection>
                )}

                {/* Emergency */}
                {selected.emergencyContact && (selected.emergencyContact.name || selected.emergencyContact.phone) && (
                  <DetailSection title="Emergency Contact">
                    <DetailRow label="Name" value={selected.emergencyContact.name} />
                    <DetailRow label="Relationship" value={selected.emergencyContact.relationship} />
                    <DetailRow label="Phone" value={selected.emergencyContact.phone} />
                  </DetailSection>
                )}

                {/* Approval / member info */}
                {(selected.matchedMember || selected.memberId) && selected.status !== 'pending' && (
                  <Card>
                    <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                      <p className="text-sm text-green-800 dark:text-green-300">
                        {selected.status === 'matched' ? 'Approved' : statusDisplayLabel[selected.status] || selected.status}
                        {selected.matchedMember && (
                          <span> — <button className="font-semibold underline hover:text-green-600" onClick={() => navigate(`/members/${selected.matchedMember!._id}`)}>{selected.matchedMember.firstName} {selected.matchedMember.lastName}</button></span>
                        )}
                        {selected.processedBy && (
                          <span> by {selected.processedBy.firstName} {selected.processedBy.lastName}</span>
                        )}
                        {selected.processedAt && <span> on {formatDate(selected.processedAt)}</span>}
                      </p>
                    </div>
                  </Card>
                )}

                {/* View member link for pending submissions */}
                {selected.memberId && selected.status === 'pending' && (
                  <div className="flex items-center gap-2">
                    <button
                      className="text-sm text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                      onClick={() => navigate(`/members/${selected.memberId}`)}
                    >
                      <ExternalLink size={14} /> View member profile
                    </button>
                  </div>
                )}

                {/* Actions for pending submissions */}
                {selected.status === 'pending' && (
                  <div className="border-t border-gray-100 dark:border-gray-700 pt-5">
                    <div className="flex flex-wrap gap-3">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleApprove(selected._id)}
                        disabled={processing}
                      >
                        {processing ? <Loader2 size={14} className="animate-spin mr-1" /> : <CheckCircle2 size={14} className="mr-1" />}
                        Approve
                      </Button>
                      {selected.memberId && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.open(`/members/${selected.memberId}/edit`, '_blank')}
                        >
                          <Eye size={14} className="mr-1" /> Edit Member
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDismiss(selected._id)}
                        disabled={processing}
                        className="text-red-600 border-red-200 hover:bg-red-50 dark:text-red-400 dark:border-red-800 dark:hover:bg-red-900/20"
                      >
                        <XCircle size={14} className="mr-1" /> Decline
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Layout>
  )
}

function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2">{title}</h3>
      <div className="grid grid-cols-2 gap-x-6 gap-y-1.5">{children}</div>
    </div>
  )
}

function DetailRow({ label, value }: { label: string; value?: string }) {
  if (!value || value === '—') return null
  return (
    <div>
      <span className="text-xs text-gray-500 dark:text-gray-400">{label}</span>
      <p className="text-sm text-gray-900 dark:text-white">{value}</p>
    </div>
  )
}
