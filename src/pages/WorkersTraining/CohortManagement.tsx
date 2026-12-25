import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  BookOpen,
  Users,
  Calendar,
  Clock,
  Trash2,
  Plus,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'

import Layout from '@/components/Layout'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { workersTrainingService } from '@/services/workers-training'
import { Cohort, CohortStatus, CohortType, CohortQueryParams, WTPagination } from '@/types/workers-training'
import { showToast } from '@/utils/toast'

export default function CohortManagement() {
  const navigate = useNavigate()
  const [cohorts, setCohorts] = useState<Cohort[]>([])
  const [loading, setLoading] = useState(true)
  const [pagination, setPagination] = useState<WTPagination>({ page: 1, limit: 25, pages: 1, total: 0 })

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
      const response = await workersTrainingService.getCohorts(filters)
      setCohorts(response.data || [])
      setPagination(response.pagination)
    } catch (error) {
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
      } catch (error) {
        showToast.error('Failed to delete cohort')
      }
    }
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
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/workers-training')}
            className="flex items-center gap-1.5 text-sm"
          >
            Back to Overview
          </Button>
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
              className="h-9 px-3 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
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
              className="h-9 px-3 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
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
                  : 'Create your first training cohort.'}
              </p>
              <Button size="sm" onClick={() => navigate('/workers-training')}>
                Back to Overview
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
    </Layout>
  )
}
