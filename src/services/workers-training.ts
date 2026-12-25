import { apiService } from './api';
import {
  Cohort,
  WorkerTrainee,
  CreateCohortData,
  CreateWorkerTraineeData,
  PublicTrainingRegistrationData,
  CohortQueryParams,
  TraineeQueryParams,
  CohortStatisticsResponse,
  TraineeStatisticsResponse,
  WTPagination,
  TrainingOutcome,
  AttendanceStatus,
  CohortStatus,
} from '@/types/workers-training';

interface WTPaginatedResponse<T> {
  data: T[];
  pagination: WTPagination;
}

class WorkersTrainingService {
  // ── Cohorts ──────────────────────────────────────────────

  async getCohorts(params?: CohortQueryParams): Promise<WTPaginatedResponse<Cohort>> {
    return apiService.get('/workers-training/cohorts', {
      params: params ? {
        ...params,
        startDateFrom: params.startDateFrom?.toISOString(),
        startDateTo: params.startDateTo?.toISOString(),
      } : undefined,
    });
  }

  async getCohort(id: string): Promise<Cohort> {
    return apiService.get(`/workers-training/cohorts/${id}`);
  }

  async getCohortOverview(id: string): Promise<{ cohort: Cohort; trainees: WorkerTrainee[]; summary: { totalTrainees: number; statusBreakdown: Record<string, number>; completionRate: number } }> {
    return apiService.get(`/workers-training/cohorts/${id}/overview`);
  }

  async createCohort(data: CreateCohortData): Promise<Cohort> {
    return apiService.post('/workers-training/cohorts', data);
  }

  async updateCohort(id: string, data: Partial<CreateCohortData>): Promise<Cohort> {
    return apiService.patch(`/workers-training/cohorts/${id}`, data);
  }

  async updateCohortStatus(id: string, status: CohortStatus): Promise<Cohort> {
    return apiService.patch(`/workers-training/cohorts/${id}/status`, { status });
  }

  async deleteCohort(id: string): Promise<void> {
    await apiService.delete(`/workers-training/cohorts/${id}`);
  }

  async getCohortStatistics(): Promise<CohortStatisticsResponse> {
    return apiService.get('/workers-training/cohorts/statistics');
  }

  async getOpenCohorts(): Promise<Cohort[]> {
    return apiService.get('/workers-training/cohorts/open');
  }

  // ── Trainees ─────────────────────────────────────────────

  async getTrainees(params?: TraineeQueryParams): Promise<WTPaginatedResponse<WorkerTrainee>> {
    return apiService.get('/workers-training/trainees', { params });
  }

  async getTrainee(id: string): Promise<WorkerTrainee> {
    return apiService.get(`/workers-training/trainees/${id}`);
  }

  async enrollTrainee(data: CreateWorkerTraineeData): Promise<WorkerTrainee> {
    return apiService.post('/workers-training/trainees/enroll', data);
  }

  async bulkEnroll(cohort: string, members: string[]): Promise<{ enrolled: number; skipped: number; errors: string[] }> {
    return apiService.post('/workers-training/trainees/bulk-enroll', { cohort, members });
  }

  async publicEnroll(data: PublicTrainingRegistrationData): Promise<WorkerTrainee> {
    return apiService.post('/workers-training/trainees/public-enroll', {
      cohort: data.cohortId,
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      phone: data.phone,
      emergencyContact: data.emergencyContact,
      emergencyPhone: data.emergencyPhone,
      hasTransportation: data.hasTransportation,
      needsAccommodation: data.needsAccommodation,
      accommodationDetails: data.accommodationDetails,
    });
  }

  async getTraineesByCohort(cohortId: string, params?: Partial<TraineeQueryParams>): Promise<WTPaginatedResponse<WorkerTrainee>> {
    return apiService.get(`/workers-training/trainees/cohort/${cohortId}`, { params });
  }

  async getTraineesByMember(memberId: string): Promise<WorkerTrainee[]> {
    return apiService.get(`/workers-training/trainees/member/${memberId}`);
  }

  async updateTrainee(id: string, data: { status?: string; assignedMentor?: string; supervisor?: string; dropoutReason?: string; notes?: string; tags?: string[] }): Promise<WorkerTrainee> {
    return apiService.patch(`/workers-training/trainees/${id}`, data);
  }

  async removeTrainee(id: string): Promise<void> {
    await apiService.delete(`/workers-training/trainees/${id}`);
  }

  async assignToUnit(traineeId: string, unitId: string, outcome: TrainingOutcome): Promise<WorkerTrainee> {
    return apiService.patch(`/workers-training/trainees/${traineeId}/assign-unit`, { unitId, outcome });
  }

  async recordAttendance(
    traineeId: string,
    attendanceData: {
      sessionId: string;
      sessionDate: Date;
      status: AttendanceStatus;
      checkinTime?: Date;
      checkoutTime?: Date;
      notes?: string;
    }
  ): Promise<WorkerTrainee> {
    return apiService.post(`/workers-training/trainees/${traineeId}/attendance`, {
      ...attendanceData,
      sessionDate: attendanceData.sessionDate.toISOString(),
      checkinTime: attendanceData.checkinTime?.toISOString(),
      checkoutTime: attendanceData.checkoutTime?.toISOString(),
    });
  }

  async gradeAssignment(
    traineeId: string,
    gradingData: {
      assignmentId: string;
      title: string;
      score: number;
      maxScore: number;
      grade?: string;
      feedback?: string;
    }
  ): Promise<WorkerTrainee> {
    return apiService.post(`/workers-training/trainees/${traineeId}/grade`, gradingData);
  }

  async getTraineeStatistics(cohortId?: string): Promise<TraineeStatisticsResponse> {
    return apiService.get('/workers-training/trainees/statistics', {
      params: cohortId ? { cohortId } : undefined,
    });
  }

  // ── Display helpers ──────────────────────────────────────

  getCohortTypeDisplayName(type: string): string {
    const typeMap: Record<string, string> = {
      'DAVID_COMPANY': 'David Company',
      'LXL_FOUNDATION': 'LXL Foundation',
      'LXL_INTERMEDIATE': 'LXL Intermediate',
      'LXL_ADVANCED': 'LXL Advanced',
      'PASTORAL_TRAINING': 'Pastoral Training',
      'MINISTRY_LEADERSHIP': 'Ministry Leadership',
      'SPECIAL_TRAINING': 'Special Training',
    };
    return typeMap[type] || type;
  }

  getCohortStatusDisplayName(status: string): string {
    const statusMap: Record<string, string> = {
      'PLANNING': 'Planning',
      'REGISTRATION_OPEN': 'Registration Open',
      'REGISTRATION_CLOSED': 'Registration Closed',
      'IN_PROGRESS': 'In Progress',
      'COMPLETED': 'Completed',
      'CANCELLED': 'Cancelled',
      'POSTPONED': 'Postponed',
    };
    return statusMap[status] || status;
  }

  getTraineeStatusDisplayName(status: string): string {
    const statusMap: Record<string, string> = {
      'REGISTERED': 'Registered',
      'IN_PROGRESS': 'In Progress',
      'COMPLETED': 'Completed',
      'DROPPED_OUT': 'Dropped Out',
      'DEFERRED': 'Deferred',
      'SUSPENDED': 'Suspended',
    };
    return statusMap[status] || status;
  }

  getTrainingOutcomeDisplayName(outcome: string): string {
    const outcomeMap: Record<string, string> = {
      'GRADUATED': 'Graduated',
      'PROMOTED_TO_DC': 'Promoted to DC',
      'PROMOTED_TO_LXL': 'Promoted to LXL',
      'PROMOTED_TO_LEADERSHIP': 'Promoted to Leadership',
      'ASSIGNED_TO_UNIT': 'Assigned to Unit',
      'ASSIGNED_TO_MINISTRY': 'Assigned to Ministry',
      'INCOMPLETE': 'Incomplete',
      'FAILED': 'Failed',
    };
    return outcomeMap[outcome] || outcome;
  }
}

export const workersTrainingService = new WorkersTrainingService();
export default workersTrainingService;
