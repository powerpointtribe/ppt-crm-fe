import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  GraduationCap,
  Users,
  Plus,
  BookOpen,
  TrendingUp,
  Calendar,
  ChevronRight,
  ArrowUpRight,
} from 'lucide-react'

import Layout from '@/components/Layout'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { workersTrainingService } from '@/services/workers-training'
import {
  Cohort,
  CohortStatisticsResponse,
  TraineeStatisticsResponse,
  CohortStatus,
} from '@/types/workers-training'

export default function WorkersTraining() {
  const navigate = useNavigate()
  const [cohorts, setCohorts] = useState<Cohort[]>([])
  const [cohortStats, setCohortStats] = useState<CohortStatisticsResponse | null>(null)
  const [traineeStats, setTraineeStats] = useState<TraineeStatisticsResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [cohortsRes, cohortStatsRes, traineeStatsRes] = await Promise.all([
        workersTrainingService.getCohorts({ limit: 8, sortBy: 'startDate', sortOrder: 'desc' }),
        workersTrainingService.getCohortStatistics(),
        workersTrainingService.getTraineeStatistics(),
      ])

      setCohorts(cohortsRes.data || [])
      setCohortStats(cohortStatsRes)
      setTraineeStats(traineeStatsRes)
    } catch (error) {
    } finally {
      setLoading(false)
    }
  }

  const getStatusDot = (status: CohortStatus | string) => {
    const colors: Record<string, string> = {
      [CohortStatus.PLANNING]: 'bg-slate-400',
      [CohortStatus.REGISTRATION_OPEN]: 'bg-emerald-500',
      [CohortStatus.REGISTRATION_CLOSED]: 'bg-amber-500',
      [CohortStatus.IN_PROGRESS]: 'bg-blue-500',
      [CohortStatus.COMPLETED]: 'bg-violet-500',
      [CohortStatus.CANCELLED]: 'bg-red-500',
      [CohortStatus.POSTPONED]: 'bg-orange-400',
    }
    return colors[status] || 'bg-slate-400'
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

  const formatDate = (d: Date | string) => {
    const date = new Date(d)
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  }

  if (loading) {
    return (
      <Layout>
        <div className="animate-pulse space-y-5">
          <div className="h-7 bg-gray-200 rounded w-48" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-20 bg-gray-200 rounded-xl" />
            ))}
          </div>
          <div className="h-80 bg-gray-200 rounded-xl" />
        </div>
      </Layout>
    )
  }

  const activeCount = cohortStats?.activeCohorts?.length || 0
  const upcomingCount = cohortStats?.upcomingCohorts?.length || 0

  return (
    <Layout>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-blue-600" />
              Workers Training
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Manage cohorts, track progress, develop leaders
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate('/workers-training/cohorts')}
              className="flex items-center gap-1.5 text-sm"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Cohorts
            </Button>
            <Button
              size="sm"
              onClick={() => navigate('/workers-training/trainees/assignment')}
              className="flex items-center gap-1.5 text-sm"
            >
              <Users className="w-3.5 h-3.5" />
              Trainees
            </Button>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="px-4 py-3.5">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Cohorts</p>
            <div className="flex items-end justify-between mt-1">
              <span className="text-2xl font-bold text-gray-900">
                {cohortStats?.totalCohorts || 0}
              </span>
              <BookOpen className="w-5 h-5 text-blue-500 opacity-60" />
            </div>
          </Card>

          <Card className="px-4 py-3.5">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Trainees</p>
            <div className="flex items-end justify-between mt-1">
              <span className="text-2xl font-bold text-gray-900">
                {traineeStats?.totalTrainees || cohortStats?.totalParticipants || 0}
              </span>
              <Users className="w-5 h-5 text-emerald-500 opacity-60" />
            </div>
          </Card>

          <Card className="px-4 py-3.5">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Avg Attendance</p>
            <div className="flex items-end justify-between mt-1">
              <span className="text-2xl font-bold text-gray-900">
                {traineeStats?.avgAttendance ? `${traineeStats.avgAttendance.toFixed(0)}%` : '—'}
              </span>
              <TrendingUp className="w-5 h-5 text-violet-500 opacity-60" />
            </div>
          </Card>

          <Card className="px-4 py-3.5">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Active Now</p>
            <div className="flex items-end justify-between mt-1">
              <span className="text-2xl font-bold text-gray-900">{activeCount}</span>
              <Calendar className="w-5 h-5 text-amber-500 opacity-60" />
            </div>
          </Card>
        </div>

        {/* Main Content: Cohorts Table + Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Cohorts Table */}
          <div className="lg:col-span-2">
            <Card>
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                <h2 className="text-sm font-semibold text-gray-900">Recent Cohorts</h2>
                <button
                  onClick={() => navigate('/workers-training/cohorts')}
                  className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-0.5"
                >
                  View all <ChevronRight className="w-3 h-3" />
                </button>
              </div>

              {cohorts.length === 0 ? (
                <div className="text-center py-14 px-4">
                  <BookOpen className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                  <p className="text-sm font-medium text-gray-900 mb-1">No cohorts yet</p>
                  <p className="text-xs text-gray-500 mb-4">Create your first training cohort to get started.</p>
                  <Button size="sm" onClick={() => navigate('/workers-training/cohorts')}>
                    <BookOpen className="w-3.5 h-3.5 mr-1" /> View Cohorts
                  </Button>
                </div>
              ) : (
                <div className="divide-y divide-gray-50">
                  {cohorts.map((cohort) => (
                    <div
                      key={cohort._id}
                      className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50/60 transition-colors group"
                    >
                      <div className={`w-2 h-2 rounded-full shrink-0 ${getStatusDot(cohort.status)}`} />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-900 truncate">
                            {cohort.name}
                          </span>
                          <span className="text-[10px] text-gray-400 font-mono shrink-0">
                            {cohort.code}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 mt-0.5 text-xs text-gray-500">
                          <span>{workersTrainingService.getCohortTypeDisplayName(cohort.type)}</span>
                          <span className="text-gray-300">·</span>
                          <span>{formatDate(cohort.startDate)}</span>
                        </div>
                      </div>

                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ring-1 ring-inset shrink-0 hidden sm:inline-flex ${getStatusBadge(cohort.status)}`}>
                        {workersTrainingService.getCohortStatusDisplayName(cohort.status)}
                      </span>

                      <div className="text-xs text-gray-500 font-medium tabular-nums shrink-0 w-12 text-right">
                        {cohort.currentParticipants}/{cohort.maxParticipants || '∞'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-5">
            {/* Quick Actions */}
            <Card className="p-4">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Quick Actions</h3>
              <div className="space-y-1.5">
                {[
                  { label: 'Manage Cohorts', icon: BookOpen, path: '/workers-training/cohorts' },
                  { label: 'Trainee Assignment', icon: ArrowUpRight, path: '/workers-training/trainees/assignment' },
                ].map((action) => (
                  <button
                    key={action.path}
                    onClick={() => navigate(action.path)}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors text-left"
                  >
                    <action.icon className="w-4 h-4 text-gray-400" />
                    {action.label}
                    <ChevronRight className="w-3 h-3 text-gray-300 ml-auto" />
                  </button>
                ))}
              </div>
            </Card>

            {/* Upcoming Cohorts */}
            {upcomingCount > 0 && (
              <Card className="p-4">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Upcoming</h3>
                <div className="space-y-3">
                  {cohortStats!.upcomingCohorts.map((c) => (
                    <div key={c._id} className="flex items-start gap-2.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{c.name}</p>
                        <p className="text-xs text-gray-500">
                          Starts {c.startDate ? formatDate(c.startDate) : '—'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Status Breakdown */}
            {cohortStats?.byStatus && cohortStats.byStatus.length > 0 && (
              <Card className="p-4">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">By Status</h3>
                <div className="space-y-2">
                  {cohortStats.byStatus.map((item) => (
                    <div key={item._id} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${getStatusDot(item._id)}`} />
                        <span className="text-xs text-gray-600">
                          {workersTrainingService.getCohortStatusDisplayName(item._id)}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-gray-900 tabular-nums">{item.count}</span>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>
    </Layout>
  )
}
