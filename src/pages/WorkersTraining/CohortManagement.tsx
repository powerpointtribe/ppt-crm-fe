import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  BookOpen,
  Users,
  Calendar,
  Clock,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Plus,
  Pencil,
  X,
} from 'lucide-react'

import Layout from '@/components/Layout'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { workersTrainingService } from '@/services/workers-training'
import { Cohort, CohortStatus, CohortType, CohortQueryParams, WTPagination, CreateCohortData } from '@/types/workers-training'
import { showToast } from '@/utils/toast'

const INITIAL_FORM: Partial<CreateCohortData> & { status?: CohortStatus } = {
  name: '',
  code: '',
  type: CohortType.DAVID_COMPANY,
  status: CohortStatus.PLANNING,
  description: '',
  startDate: undefined,
  endDate: undefined,
  registrationStartDate: undefined,
  registrationEndDate: undefined,
  maxParticipants: 0,
  minimumAttendance: 80,
  passingGrade: 70,
  venue: '',
  meetingDays: '',
  meetingTime: '',
  notes: '',
}

export default function CohortManagement() {
  const navigate = useNavigate()
  const [cohorts, setCohorts] = useState<Cohort[]>([])
  const [loading, setLoading] = useState(true)
  const [pagination, setPagination] = useState<WTPagination>({ page: 1, limit: 25, pages: 1, total: 0 })
  const [showModal, setShowModal] = useState(false)
  const [editingCohort, setEditingCohort] = useState<Cohort | null>(null)
  const [form, setForm] = useState(INITIAL_FORM)
  const [saving, setSaving] = useState(false)

  const [filters, setFilters] = useState<CohortQueryParams>({
    page: 1,
    limit: 25,
    search: '',
    status: undefined,
    type: undefined,
    sortBy: 'startDate',
    sortOrder: 'desc',
  })

  useEffect(() => {
    fetchCohorts()
  }, [filters])

  const fetchCohorts = async () => {
    try {
      setLoading(true)
      const response = await workersTrainingService.getCohorts({
        ...filters,
        limit: filters.search ? 100 : filters.limit,
      })
      setCohorts(response.data || [])
      setPagination(response.pagination)
    } catch {
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (search: string) => {
    setFilters(prev => ({ ...prev, search, page: 1 }))
  }

  const handleStatusFilter = (status: CohortStatus | '') => {
    setFilters(prev => ({ ...prev, status: status || undefined, page: 1 }))
  }

  const handleTypeFilter = (type: CohortType | '') => {
    setFilters(prev => ({ ...prev, type: type || undefined, page: 1 }))
  }

  const handlePageChange = (page: number) => {
    setFilters(prev => ({ ...prev, page }))
  }

  const handleDeleteCohort = async (cohortId: string) => {
    if (confirm('Are you sure you want to delete this cohort?')) {
      try {
        await workersTrainingService.deleteCohort(cohortId)
        showToast.success('Cohort deleted')
        fetchCohorts()
      } catch {
        showToast.error('Failed to delete cohort')
      }
    }
  }

  const openCreateModal = () => {
    setEditingCohort(null)
    setForm(INITIAL_FORM)
    setShowModal(true)
  }

  const openEditModal = (cohort: Cohort) => {
    setEditingCohort(cohort)
    setForm({
      name: cohort.name,
      code: cohort.code,
      type: cohort.type,
      status: cohort.status,
      description: cohort.description || '',
      startDate: cohort.startDate ? new Date(cohort.startDate) : undefined,
      endDate: cohort.endDate ? new Date(cohort.endDate) : undefined,
      registrationStartDate: cohort.registrationStartDate ? new Date(cohort.registrationStartDate) : undefined,
      registrationEndDate: cohort.registrationEndDate ? new Date(cohort.registrationEndDate) : undefined,
      maxParticipants: cohort.maxParticipants || 0,
      minimumAttendance: cohort.minimumAttendance ?? 80,
      passingGrade: cohort.passingGrade ?? 70,
      venue: cohort.venue || '',
      meetingDays: cohort.meetingDays || '',
      meetingTime: cohort.meetingTime || '',
      notes: cohort.notes || '',
    })
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!form.name?.trim() || !form.code?.trim() || !form.startDate || !form.endDate) {
      showToast.error('Name, code, start date and end date are required')
      return
    }

    setSaving(true)
    try {
      const payload = {
        ...form,
        facilitators: [],
        modules: [],
        assignments: [],
      } as CreateCohortData

      if (editingCohort) {
        await workersTrainingService.updateCohort(editingCohort._id, payload)
        showToast.success('Cohort updated')
      } else {
        await workersTrainingService.createCohort(payload)
        showToast.success('Cohort created')
      }
      setShowModal(false)
      fetchCohorts()
    } catch {
      showToast.error(editingCohort ? 'Failed to update cohort' : 'Failed to create cohort')
    } finally {
      setSaving(false)
    }
  }

  const toDateInput = (d: Date | string | undefined) => {
    if (!d) return ''
    const date = new Date(d)
    return date.toISOString().split('T')[0]
  }

  const getStatusBadge = (status: CohortStatus) => {
    const styles: Record<string, string> = {
      [CohortStatus.PLANNING]: 'bg-slate-50 text-slate-700 ring-slate-200',
      [CohortStatus.REGISTRATION_OPEN]: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
      [CohortStatus.REGISTRATION_CLOSED]: 'bg-amber-50 text-amber-700 ring-amber-200',
      [CohortStatus.IN_PROGRESS]: 'bg-blue-50 text-blue-700 ring-blue-200',
      [CohortStatus.COMPLETED]: 'bg-violet-50 text-violet-700 ring-violet-200',
      [CohortStatus.CANCELLED]: 'bg-red-50 text-red-700 ring-red-200',
      [CohortStatus.POSTPONED]: 'bg-orange-50 text-orange-700 ring-orange-200',
    }
    return styles[status] || 'bg-slate-50 text-slate-700 ring-slate-200'
  }

  const formatDate = (d: Date | string) =>
    new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: '2-digit' })

  const selectClass = "h-9 px-3 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
  const labelClass = "block text-xs font-medium text-gray-600 mb-1"

  return (
    <Layout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-blue-600" />
              Cohort Management
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">Create and manage training cohorts</p>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={openCreateModal}
              className="flex items-center gap-1.5 text-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              New Cohort
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate('/workers-training')}
              className="flex items-center gap-1.5 text-sm"
            >
              Back to Overview
            </Button>
          </div>
        </div>

        {/* Filters */}
        <Card className="px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <Input
                  placeholder="Search cohorts..."
                  value={filters.search || ''}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="pl-9 h-9 text-sm"
                />
              </div>
            </div>

            <select
              value={filters.status || ''}
              onChange={(e) => handleStatusFilter(e.target.value as CohortStatus | '')}
              className={selectClass}
            >
              <option value="">All Status</option>
              {Object.values(CohortStatus).map(status => (
                <option key={status} value={status}>
                  {workersTrainingService.getCohortStatusDisplayName(status)}
                </option>
              ))}
            </select>

            <select
              value={filters.type || ''}
              onChange={(e) => handleTypeFilter(e.target.value as CohortType | '')}
              className={selectClass}
            >
              <option value="">All Types</option>
              {Object.values(CohortType).map(type => (
                <option key={type} value={type}>
                  {workersTrainingService.getCohortTypeDisplayName(type)}
                </option>
              ))}
            </select>
          </div>
        </Card>

        {/* Cohorts Table */}
        <Card>
          {loading ? (
            <div className="p-4 space-y-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="animate-pulse flex items-center gap-3 py-2">
                  <div className="w-8 h-8 bg-gray-200 rounded-lg" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3.5 bg-gray-200 rounded w-2/3" />
                    <div className="h-3 bg-gray-200 rounded w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : cohorts.length === 0 ? (
            <div className="text-center py-16 px-4">
              <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-sm font-medium text-gray-900 mb-1">No cohorts found</p>
              <p className="text-xs text-gray-500 mb-4">
                {filters.search || filters.status || filters.type
                  ? 'Try adjusting your filters.'
                  : 'Create your first training cohort to get started.'}
              </p>
              <Button size="sm" onClick={openCreateModal} className="flex items-center gap-1.5 mx-auto">
                <Plus className="w-3.5 h-3.5" />
                New Cohort
              </Button>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100">
                      <th className="text-left py-2.5 px-4 font-medium text-gray-500 text-xs uppercase tracking-wide">Cohort</th>
                      <th className="text-left py-2.5 px-4 font-medium text-gray-500 text-xs uppercase tracking-wide">Type</th>
                      <th className="text-left py-2.5 px-4 font-medium text-gray-500 text-xs uppercase tracking-wide">Status</th>
                      <th className="text-left py-2.5 px-4 font-medium text-gray-500 text-xs uppercase tracking-wide">Schedule</th>
                      <th className="text-left py-2.5 px-4 font-medium text-gray-500 text-xs uppercase tracking-wide">Size</th>
                      <th className="text-right py-2.5 px-4 font-medium text-gray-500 text-xs uppercase tracking-wide">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {cohorts.map((cohort) => (
                      <tr
                        key={cohort._id}
                        className="hover:bg-gray-50/60 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <p className="font-medium text-gray-900">{cohort.name}</p>
                          <p className="text-xs text-gray-400 font-mono">{cohort.code}</p>
                        </td>
                        <td className="py-3 px-4 text-gray-600 text-xs">
                          {workersTrainingService.getCohortTypeDisplayName(cohort.type)}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ring-1 ring-inset ${getStatusBadge(cohort.status)}`}>
                            {workersTrainingService.getCohortStatusDisplayName(cohort.status)}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-xs space-y-0.5">
                            <div className="flex items-center gap-1 text-gray-600">
                              <Calendar className="w-3 h-3 shrink-0" />
                              {formatDate(cohort.startDate)} — {formatDate(cohort.endDate)}
                            </div>
                            {cohort.meetingDays && (
                              <div className="flex items-center gap-1 text-gray-400">
                                <Clock className="w-3 h-3 shrink-0" />
                                {cohort.meetingDays} {cohort.meetingTime && `· ${cohort.meetingTime}`}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5 text-xs font-medium text-gray-700">
                            <Users className="w-3 h-3 text-gray-400" />
                            {cohort.currentParticipants}/{cohort.maxParticipants || '∞'}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex justify-end gap-1">
                            <button
                              onClick={() => openEditModal(cohort)}
                              className="p-1.5 rounded-md text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                              title="Edit"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteCohort(cohort._id)}
                              className="p-1.5 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {pagination.pages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 text-xs">
                  <span className="text-gray-500">
                    {((pagination.page - 1) * pagination.limit) + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      disabled={pagination.page === 1}
                      onClick={() => handlePageChange(pagination.page - 1)}
                      className="p-1.5 rounded-md hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    {[...Array(Math.min(pagination.pages, 5))].map((_, i) => {
                      const page = i + 1
                      return (
                        <button
                          key={page}
                          onClick={() => handlePageChange(page)}
                          className={`w-7 h-7 rounded-md text-xs font-medium ${
                            pagination.page === page
                              ? 'bg-blue-600 text-white'
                              : 'text-gray-600 hover:bg-gray-100'
                          }`}
                        >
                          {page}
                        </button>
                      )
                    })}
                    <button
                      disabled={pagination.page === pagination.pages}
                      onClick={() => handlePageChange(pagination.page + 1)}
                      className="p-1.5 rounded-md hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </Card>
      </div>

      {/* Create / Edit Cohort Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-5 py-4 border-b border-gray-100 flex items-center justify-between rounded-t-xl">
              <h2 className="text-base font-semibold text-gray-900">
                {editingCohort ? 'Edit Cohort' : 'New Cohort'}
              </h2>
              <button onClick={() => setShowModal(false)} className="p-1 rounded-md hover:bg-gray-100">
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Name & Code */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Cohort Name *</label>
                  <Input
                    value={form.name || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g. David Company Cohort 14"
                    className="h-9 text-sm"
                  />
                </div>
                <div>
                  <label className={labelClass}>Code *</label>
                  <Input
                    value={form.code || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, code: e.target.value }))}
                    placeholder="e.g. DC-14"
                    className="h-9 text-sm"
                  />
                </div>
              </div>

              {/* Type & Status */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Type</label>
                  <select
                    value={form.type || CohortType.DAVID_COMPANY}
                    onChange={(e) => setForm(prev => ({ ...prev, type: e.target.value as CohortType }))}
                    className={`${selectClass} w-full`}
                  >
                    {Object.values(CohortType).map(t => (
                      <option key={t} value={t}>{workersTrainingService.getCohortTypeDisplayName(t)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Status</label>
                  <select
                    value={form.status || CohortStatus.PLANNING}
                    onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as CohortStatus }))}
                    className={`${selectClass} w-full`}
                  >
                    {Object.values(CohortStatus).map(s => (
                      <option key={s} value={s}>{workersTrainingService.getCohortStatusDisplayName(s)}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className={labelClass}>Description</label>
                <textarea
                  value={form.description || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                  rows={2}
                  placeholder="Brief description of this cohort..."
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Start Date *</label>
                  <input
                    type="date"
                    value={toDateInput(form.startDate)}
                    onChange={(e) => setForm(prev => ({ ...prev, startDate: e.target.value ? new Date(e.target.value) : undefined }))}
                    className={`${selectClass} w-full`}
                  />
                </div>
                <div>
                  <label className={labelClass}>End Date *</label>
                  <input
                    type="date"
                    value={toDateInput(form.endDate)}
                    onChange={(e) => setForm(prev => ({ ...prev, endDate: e.target.value ? new Date(e.target.value) : undefined }))}
                    className={`${selectClass} w-full`}
                  />
                </div>
              </div>

              {/* Registration Dates */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Registration Opens</label>
                  <input
                    type="date"
                    value={toDateInput(form.registrationStartDate)}
                    onChange={(e) => setForm(prev => ({ ...prev, registrationStartDate: e.target.value ? new Date(e.target.value) : undefined }))}
                    className={`${selectClass} w-full`}
                  />
                </div>
                <div>
                  <label className={labelClass}>Registration Closes</label>
                  <input
                    type="date"
                    value={toDateInput(form.registrationEndDate)}
                    onChange={(e) => setForm(prev => ({ ...prev, registrationEndDate: e.target.value ? new Date(e.target.value) : undefined }))}
                    className={`${selectClass} w-full`}
                  />
                </div>
              </div>

              {/* Meeting Details */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>Meeting Days</label>
                  <Input
                    value={form.meetingDays || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, meetingDays: e.target.value }))}
                    placeholder="e.g. Saturdays"
                    className="h-9 text-sm"
                  />
                </div>
                <div>
                  <label className={labelClass}>Meeting Time</label>
                  <Input
                    value={form.meetingTime || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, meetingTime: e.target.value }))}
                    placeholder="e.g. 10:00 AM"
                    className="h-9 text-sm"
                  />
                </div>
                <div>
                  <label className={labelClass}>Venue</label>
                  <Input
                    value={form.venue || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, venue: e.target.value }))}
                    placeholder="e.g. Main Hall"
                    className="h-9 text-sm"
                  />
                </div>
              </div>

              {/* Capacity & Thresholds */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>Max Participants</label>
                  <Input
                    type="number"
                    value={form.maxParticipants ?? 0}
                    onChange={(e) => setForm(prev => ({ ...prev, maxParticipants: parseInt(e.target.value) || 0 }))}
                    min={0}
                    className="h-9 text-sm"
                  />
                </div>
                <div>
                  <label className={labelClass}>Min Attendance %</label>
                  <Input
                    type="number"
                    value={form.minimumAttendance ?? 80}
                    onChange={(e) => setForm(prev => ({ ...prev, minimumAttendance: parseInt(e.target.value) || 80 }))}
                    min={0}
                    max={100}
                    className="h-9 text-sm"
                  />
                </div>
                <div>
                  <label className={labelClass}>Passing Grade %</label>
                  <Input
                    type="number"
                    value={form.passingGrade ?? 70}
                    onChange={(e) => setForm(prev => ({ ...prev, passingGrade: parseInt(e.target.value) || 70 }))}
                    min={0}
                    max={100}
                    className="h-9 text-sm"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className={labelClass}>Notes</label>
                <textarea
                  value={form.notes || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                  rows={2}
                  placeholder="Internal notes..."
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>
            </div>

            <div className="sticky bottom-0 bg-white px-5 py-3 border-t border-gray-100 flex justify-end gap-2 rounded-b-xl">
              <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : editingCohort ? 'Save Changes' : 'Create Cohort'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}
