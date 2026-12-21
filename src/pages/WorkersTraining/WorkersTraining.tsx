import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  GraduationCap,
  Users,
  BookOpen,
  TrendingUp,
  Calendar,
  ChevronRight,
  Plus,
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
    } catch {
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

  const formatDate = (d: Date | string) =>
    new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: '2-digit' })

  const activeCount = cohortStats?.activeCohorts?.length || 0
  const upcomingCount = cohortStats?.upcomingCohorts?.length || 0

  if (loading) {
    return (
      <Layout>
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-44" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-[72px] bg-gray-200 rounded-xl" />
            ))}
          </div>
          <div className="h-72 bg-gray-200 rounded-xl" />
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-blue-600" />
              Workers Training
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">Manage cohorts, track progress, develop leaders</p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate('/workers-training/trainees/assignment')}
              className="flex items-center gap-1.5 text-sm"
            >
              <Users className="w-3.5 h-3.5" />
              Trainees
            </Button>
            <Button
              size="sm"
              onClick={() => navigate('/workers-training/cohorts')}
              className="flex items-center gap-1.5 text-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              New Cohort
            </Button>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Card className="px-4 py-3 border-l-2 border-l-blue-500">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Cohorts</p>
            <span className="text-2xl font-bold text-gray-900 mt-0.5 block">
              {cohortStats?.totalCohorts || 0}
            </span>
          </Card>

          <Card className="px-4 py-3 border-l-2 border-l-emerald-500">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Trainees</p>
            <span className="text-2xl font-bold text-gray-900 mt-0.5 block">
              {traineeStats?.totalTrainees || cohortStats?.totalParticipants || 0}
            </span>
          </Card>

          <Card className="px-4 py-3 border-l-2 border-l-violet-500">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Avg Attendance</p>
            <span className="text-2xl font-bold text-gray-900 mt-0.5 block">
              {traineeStats?.avgAttendance ? `${traineeStats.avgAttendance.toFixed(0)}%` : '—'}
            </span>
          </Card>

          <Card className="px-4 py-3 border-l-2 border-l-amber-500">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Active Now</p>
            <span className="text-2xl font-bold text-gray-900 mt-0.5 block">{activeCount}</span>
          </Card>
        </div>

        {/* Main Content: Cohorts + Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Recent Cohorts */}
          <div className="lg:col-span-2">
            <Card>
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-100">
                <h2 className="text-sm font-semibold text-gray-900">Recent Cohorts</h2>
                <button
                  onClick={() => navigate('/workers-training/cohorts')}
                  className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-0.5"
                >
                  View all <ChevronRight className="w-3 h-3" />
                </button>
              </div>

              {cohorts.length === 0 ? (
                <div className="text-center py-12 px-4">
                  <BookOpen className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm font-medium text-gray-900 mb-1">No cohorts yet</p>
                  <p className="text-xs text-gray-500 mb-3">Create your first training cohort to get started.</p>
                  <Button size="sm" onClick={() => navigate('/workers-training/cohorts')} className="flex items-center gap-1.5 mx-auto">
                    <Plus className="w-3.5 h-3.5" /> New Cohort
                  </Button>
                </div>
              ) : (
                <div className="divide-y divide-gray-50">
                  {cohorts.map((cohort) => (
                    <div
                      key={cohort._id}
                      onClick={() => navigate(`/workers-training/cohorts/${cohort._id}/assignment`)}
                      className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50/60 transition-colors cursor-pointer"
                    >
                      <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${getStatusDot(cohort.status)}`} />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-900 truncate">{cohort.name}</span>
                          <span className="text-[10px] text-gray-400 font-mono shrink-0">{cohort.code}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 text-xs text-gray-500">
                          <span>{workersTrainingService.getCohortTypeDisplayName(cohort.type)}</span>
                          <span className="text-gray-300">·</span>
                          <Calendar className="w-3 h-3 text-gray-400" />
                          <span>{formatDate(cohort.startDate)}</span>
                        </div>
                      </div>

                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ring-1 ring-inset shrink-0 hidden sm:inline-flex ${getStatusBadge(cohort.status)}`}>
                        {workersTrainingService.getCohortStatusDisplayName(cohort.status)}
                      </span>

                      <div className="flex items-center gap-1 text-xs text-gray-500 font-medium tabular-nums shrink-0">
                        <Users className="w-3 h-3 text-gray-400" />
                        {cohort.currentParticipants}/{cohort.maxParticipants || '∞'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Quick Actions */}
            <Card className="p-3.5">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2.5">Quick Actions</h3>
              <div className="space-y-1">
                {[
                  { label: 'Manage Cohorts', icon: BookOpen, path: '/workers-training/cohorts' },
                  { label: 'Trainee Assignment', icon: ArrowUpRight, path: '/workers-training/trainees/assignment' },
                ].map((action) => (
                  <button
                    key={action.path}
                    onClick={() => navigate(action.path)}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors text-left"
                  >
                    <action.icon className="w-3.5 h-3.5 text-gray-400" />
                    {action.label}
                    <ChevronRight className="w-3 h-3 text-gray-300 ml-auto" />
                  </button>
                ))}
              </div>
            </Card>

            {/* Upcoming Cohorts */}
            {upcomingCount > 0 && (
              <Card className="p-3.5">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2.5">Upcoming</h3>
                <div className="space-y-2.5">
                  {cohortStats!.upcomingCohorts.map((c) => (
                    <div key={c._id} className="flex items-start gap-2">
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
              <Card className="p-3.5">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2.5">By Status</h3>
                <div className="space-y-1.5">
                  {cohortStats.byStatus.map((item) => (
                    <div key={item._id} className="flex items-center justify-between py-0.5">
                      <div className="flex items-center gap-2">
                        <div className={`w-1.5 h-1.5 rounded-full ${getStatusDot(item._id)}`} />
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
