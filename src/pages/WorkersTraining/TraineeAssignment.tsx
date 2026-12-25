import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  Users,
  Building,
  Award,
  Search,
  CheckCircle,
  AlertCircle,
  ArrowRight,
  User,
  Calendar,
  Target,
  X,
} from 'lucide-react'

import Layout from '@/components/Layout'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { workersTrainingService } from '@/services/workers-training'
import { groupsService } from '@/services/groups'
import {
  WorkerTrainee,
  WorkersTrainingStatus,
  TrainingOutcome
} from '@/types/workers-training'
import { Group } from '@/types'

interface AssignmentDialogProps {
  trainee: WorkerTrainee | null
  isOpen: boolean
  onClose: () => void
  onAssign: (unitId: string, outcome: TrainingOutcome) => Promise<void>
  availableUnits: Group[]
}

const AssignmentDialog = ({
  trainee,
  isOpen,
  onClose,
  onAssign,
  availableUnits
}: AssignmentDialogProps) => {
  const [selectedUnit, setSelectedUnit] = useState<string>('')
  const [selectedOutcome, setSelectedOutcome] = useState<TrainingOutcome>(TrainingOutcome.ASSIGNED_TO_UNIT)
  const [loading, setLoading] = useState(false)

  const handleAssign = async () => {
    if (!selectedUnit || !trainee) return
    try {
      setLoading(true)
      await onAssign(selectedUnit, selectedOutcome)
      onClose()
      setSelectedUnit('')
    } catch {
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen || !trainee) return null

  const outcomes = [
    { value: TrainingOutcome.ASSIGNED_TO_UNIT, label: 'Assigned to Unit', icon: Building },
    { value: TrainingOutcome.ASSIGNED_TO_MINISTRY, label: 'Assigned to Ministry', icon: Users },
    { value: TrainingOutcome.GRADUATED, label: 'Graduated', icon: Award },
    { value: TrainingOutcome.PROMOTED_TO_LEADERSHIP, label: 'Promoted to Leadership', icon: Target },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white px-5 py-4 border-b border-gray-100 flex items-center justify-between rounded-t-xl">
          <div>
            <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-blue-600" />
              Assign Trainee
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Assign {trainee.member} to a unit for internship
            </p>
          </div>
          <button onClick={onClose} className="p-1 rounded-md hover:bg-gray-100">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Outcome */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-2">Training Outcome *</label>
            <div className="grid grid-cols-2 gap-2">
              {outcomes.map((o) => (
                <label
                  key={o.value}
                  className={`cursor-pointer p-2.5 border rounded-lg transition-all text-sm ${
                    selectedOutcome === o.value
                      ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-200'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="outcome"
                    value={o.value}
                    checked={selectedOutcome === o.value}
                    onChange={(e) => setSelectedOutcome(e.target.value as TrainingOutcome)}
                    className="sr-only"
                  />
                  <div className="flex items-center gap-2">
                    <o.icon className="w-3.5 h-3.5 text-blue-600" />
                    <span className="text-xs font-medium">{o.label}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Unit Selection */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-2">Select Unit *</label>
            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              {availableUnits.map((unit) => (
                <label
                  key={unit._id}
                  className={`cursor-pointer flex items-center justify-between p-3 border rounded-lg transition-all ${
                    selectedUnit === unit._id
                      ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-200'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="unit"
                    value={unit._id}
                    checked={selectedUnit === unit._id}
                    onChange={(e) => setSelectedUnit(e.target.value)}
                    className="sr-only"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Building className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <span className="text-sm font-medium text-gray-900 truncate">{unit.name}</span>
                      <span className="text-[10px] px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded-full ring-1 ring-inset ring-gray-200 shrink-0">
                        {unit.type}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-1 ml-5.5 text-[11px] text-gray-400">
                      {unit.leader && (
                        <span className="flex items-center gap-0.5">
                          <User className="w-2.5 h-2.5" /> {unit.leader}
                        </span>
                      )}
                      <span className="flex items-center gap-0.5">
                        <Users className="w-2.5 h-2.5" /> {unit.memberCount || 0}
                      </span>
                    </div>
                  </div>
                  {selectedUnit === unit._id && (
                    <CheckCircle className="w-4 h-4 text-blue-500 shrink-0 ml-2" />
                  )}
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="sticky bottom-0 bg-white px-5 py-3 border-t border-gray-100 flex justify-end gap-2 rounded-b-xl">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleAssign} disabled={!selectedUnit || loading} className="flex items-center gap-1.5">
            {loading ? (
              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white" />
            ) : (
              <Award className="w-3.5 h-3.5" />
            )}
            Assign
          </Button>
        </div>
      </div>
    </div>
  )
}

export default function TraineeAssignment() {
  const { cohortId } = useParams<{ cohortId: string }>()
  const navigate = useNavigate()
  const [trainees, setTrainees] = useState<WorkerTrainee[]>([])
  const [availableUnits, setAvailableUnits] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<WorkersTrainingStatus | ''>('')
  const [showAssignmentDialog, setShowAssignmentDialog] = useState(false)
  const [selectedTrainee, setSelectedTrainee] = useState<WorkerTrainee | null>(null)

  useEffect(() => {
    fetchData()
  }, [cohortId])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [traineesRes, unitsRes] = await Promise.all([
        cohortId
          ? workersTrainingService.getTraineesByCohort(cohortId)
          : workersTrainingService.getTrainees({ limit: 100 }),
        groupsService.getGroups({ type: 'UNIT', limit: 100 })
      ])
      setTrainees(traineesRes.data || [])
      setAvailableUnits(unitsRes.items || [])
    } catch {
    } finally {
      setLoading(false)
    }
  }

  const handleAssignTrainee = (trainee: WorkerTrainee) => {
    setSelectedTrainee(trainee)
    setShowAssignmentDialog(true)
  }

  const handleAssignment = async (unitId: string, outcome: TrainingOutcome) => {
    if (!selectedTrainee) return
    await workersTrainingService.assignToUnit(selectedTrainee._id, unitId, outcome)
    fetchData()
  }

  const filteredTrainees = trainees.filter(trainee => {
    const matchesSearch = !searchQuery ||
      (trainee.member && trainee.member.toString().toLowerCase().includes(searchQuery.toLowerCase()))
    const matchesStatus = !statusFilter || trainee.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const completedTrainees = filteredTrainees.filter(t => t.status === WorkersTrainingStatus.COMPLETED)
  const unassignedTrainees = completedTrainees.filter(t => !t.assignedUnit)
  const assignedTrainees = completedTrainees.filter(t => t.assignedUnit)

  const getStatusBadge = (status: WorkersTrainingStatus) => {
    const styles: Record<string, string> = {
      [WorkersTrainingStatus.REGISTERED]: 'bg-blue-50 text-blue-700 ring-blue-200',
      [WorkersTrainingStatus.IN_PROGRESS]: 'bg-amber-50 text-amber-700 ring-amber-200',
      [WorkersTrainingStatus.COMPLETED]: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
      [WorkersTrainingStatus.DROPPED_OUT]: 'bg-red-50 text-red-700 ring-red-200',
      [WorkersTrainingStatus.DEFERRED]: 'bg-violet-50 text-violet-700 ring-violet-200',
      [WorkersTrainingStatus.SUSPENDED]: 'bg-orange-50 text-orange-700 ring-orange-200',
    }
    return styles[status] || 'bg-slate-50 text-slate-700 ring-slate-200'
  }

  const getOutcomeBadge = (outcome: TrainingOutcome) => {
    const styles: Record<string, string> = {
      [TrainingOutcome.GRADUATED]: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
      [TrainingOutcome.ASSIGNED_TO_UNIT]: 'bg-blue-50 text-blue-700 ring-blue-200',
      [TrainingOutcome.ASSIGNED_TO_MINISTRY]: 'bg-violet-50 text-violet-700 ring-violet-200',
      [TrainingOutcome.PROMOTED_TO_LEADERSHIP]: 'bg-amber-50 text-amber-700 ring-amber-200',
    }
    return styles[outcome] || 'bg-slate-50 text-slate-700 ring-slate-200'
  }

  const getInitials = (name: string) => {
    if (!name || typeof name !== 'string') return '?'
    return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
  }

  return (
    <Layout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
              <Award className="w-5 h-5 text-blue-600" />
              Trainee Assignment
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Assign completed trainees to units for internship
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate(cohortId ? `/workers-training/cohorts/${cohortId}` : '/workers-training')}
            className="text-sm"
          >
            Back to {cohortId ? 'Cohort' : 'Training'}
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="px-4 py-3.5">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Completed</p>
            <div className="flex items-end justify-between mt-1">
              <span className="text-2xl font-bold text-gray-900">{completedTrainees.length}</span>
              <CheckCircle className="w-4 h-4 text-emerald-500 opacity-60" />
            </div>
          </Card>
          <Card className="px-4 py-3.5">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Unassigned</p>
            <div className="flex items-end justify-between mt-1">
              <span className="text-2xl font-bold text-gray-900">{unassignedTrainees.length}</span>
              <AlertCircle className="w-4 h-4 text-orange-500 opacity-60" />
            </div>
          </Card>
          <Card className="px-4 py-3.5">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Assigned</p>
            <div className="flex items-end justify-between mt-1">
              <span className="text-2xl font-bold text-gray-900">{assignedTrainees.length}</span>
              <Building className="w-4 h-4 text-blue-500 opacity-60" />
            </div>
          </Card>
          <Card className="px-4 py-3.5">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Units</p>
            <div className="flex items-end justify-between mt-1">
              <span className="text-2xl font-bold text-gray-900">{availableUnits.length}</span>
              <Users className="w-4 h-4 text-violet-500 opacity-60" />
            </div>
          </Card>
        </div>

        {/* Filters */}
        <Card className="px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <Input
                  placeholder="Search trainees..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9 text-sm"
                />
              </div>
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as WorkersTrainingStatus | '')}
              className="h-9 px-3 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
            >
              <option value="">All Status</option>
              {Object.values(WorkersTrainingStatus).map(status => (
                <option key={status} value={status}>
                  {workersTrainingService.getTraineeStatusDisplayName(status)}
                </option>
              ))}
            </select>
          </div>
        </Card>

        {/* Trainees */}
        <Card>
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-900">Completed Trainees</h2>
            <span className="text-xs text-gray-500">{unassignedTrainees.length} pending</span>
          </div>

          {loading ? (
            <div className="p-4 space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse flex items-center gap-3 py-2">
                  <div className="w-8 h-8 bg-gray-200 rounded-full" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3.5 bg-gray-200 rounded w-2/3" />
                    <div className="h-3 bg-gray-200 rounded w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : completedTrainees.length === 0 ? (
            <div className="text-center py-14 px-4">
              <Award className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-sm font-medium text-gray-900 mb-1">No completed trainees</p>
              <p className="text-xs text-gray-500">
                {searchQuery || statusFilter
                  ? 'Try adjusting your filters.'
                  : 'Trainees appear here once they complete training.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {completedTrainees.map((trainee) => (
                <div
                  key={trainee._id}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50/60 transition-colors"
                >
                  {/* Avatar */}
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center shrink-0">
                    <span className="text-[10px] font-bold text-blue-600">
                      {getInitials(trainee.member?.toString() || '')}
                    </span>
                  </div>

                  {/* Info */}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {trainee.member}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ring-1 ring-inset ${getStatusBadge(trainee.status)}`}>
                        {workersTrainingService.getTraineeStatusDisplayName(trainee.status)}
                      </span>
                      {trainee.outcome && (
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ring-1 ring-inset ${getOutcomeBadge(trainee.outcome)}`}>
                          {workersTrainingService.getTrainingOutcomeDisplayName(trainee.outcome)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Metrics */}
                  <div className="hidden sm:flex items-center gap-4 text-xs text-gray-500 shrink-0">
                    {trainee.completionDate && (
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(trainee.completionDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                      </span>
                    )}
                    <span className="tabular-nums">{trainee.attendance.attendancePercentage.toFixed(0)}% att.</span>
                    <span className="tabular-nums">{trainee.academicPerformance.overallGrade.toFixed(0)}% grade</span>
                  </div>

                  {/* Action */}
                  <div className="shrink-0">
                    {trainee.assignedUnit ? (
                      <span className="flex items-center gap-1 text-xs font-medium text-emerald-600">
                        <CheckCircle className="w-3.5 h-3.5" />
                        Assigned
                      </span>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => handleAssignTrainee(trainee)}
                        className="flex items-center gap-1 text-xs"
                      >
                        <ArrowRight className="w-3 h-3" />
                        Assign
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <AssignmentDialog
        trainee={selectedTrainee}
        isOpen={showAssignmentDialog}
        onClose={() => {
          setShowAssignmentDialog(false)
          setSelectedTrainee(null)
        }}
        onAssign={handleAssignment}
        availableUnits={availableUnits}
      />
    </Layout>
  )
}
