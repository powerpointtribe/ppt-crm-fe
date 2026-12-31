import axios from 'axios'
import { apiService } from './api'

export type CohortType =
  | 'DAVID_COMPANY'
  | 'LXL_FOUNDATION'
  | 'LXL_INTERMEDIATE'
  | 'LXL_ADVANCED'
  | 'PASTORAL_TRAINING'
  | 'MINISTRY_LEADERSHIP'
  | 'SPECIAL_TRAINING'

export type CohortStage =
  | 'PLANNING'
  | 'REGISTRATION_OPEN'
  | 'REGISTRATION_CLOSED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'POSTPONED'

export type TraineeStatus = 'REGISTERED' | 'IN_PROGRESS' | 'COMPLETED' | 'DROPPED_OUT' | 'DEFERRED' | 'SUSPENDED'

type Person = { _id: string; firstName: string; lastName: string; email?: string; phone?: string }

export interface CohortClass {
  _id: string
  title: string
  date: string
  markedAt?: string
  presentCount?: number
}

export interface Cohort {
  _id: string
  branch: string
  name: string
  code: string
  type: CohortType
  description?: string
  status: CohortStage
  startDate: string
  endDate: string
  registrationStartDate?: string
  registrationEndDate?: string
  maxParticipants: number
  currentParticipants: number
  minimumAttendance: number
  venue?: string
  meetingDays?: string
  meetingTime?: string
  cost: number
  sessions: CohortClass[]
  coordinator?: Person | null
  facilitators?: Person[]
  notes?: string
  // Detail only
  people?: Partial<Record<TraineeStatus, number>>
  unplaced?: number
  unlinked?: number
  readyToComplete?: number
  markedSessions?: number
  classesNeeded?: number
}

export interface CohortInput {
  name: string
  type: CohortType
  startDate: string
  endDate: string
  description?: string | null
  registrationEndDate?: string | null
  maxParticipants?: number
  minimumAttendance?: number
  venue?: string | null
  meetingDays?: string | null
  meetingTime?: string | null
  cost?: number
  coordinator?: string | null
}

export interface Trainee {
  _id: string
  member?: Person | null
  applicant?: { firstName: string; lastName: string; email: string; phone: string }
  cohort?: { _id: string; name: string; code: string; type: CohortType; status: CohortStage; minimumAttendance: number; markedSessions: number }
  status: TraineeStatus
  enrollmentDate: string
  completionDate?: string
  dropoutReason?: string
  assignedUnit?: { _id: string; name: string } | null
  placementDate?: string
  attended: number
}

export interface TraineeDetail extends Omit<Trainee, 'attended' | 'cohort'> {
  cohort: { _id: string; name: string; status: CohortStage; minimumAttendance: number; sessions: CohortClass[] }
  sessionsAttended: string[]
  notes?: string
  emergencyContact?: string
  emergencyPhone?: string
  medicalNotes?: string
  dietaryRestrictions?: string
  needsAccommodation?: boolean
  accommodationDetails?: string
  enrolledBy?: Person | null
  suggestedMember?: Person | null
}

export interface TrainingSummary {
  running: number
  open: number
  inTraining: number
  completedThisYear: number
  unplaced: number
  unlinked: number
}

export interface RegisterRow {
  _id: string
  firstName: string
  lastName: string
  status: TraineeStatus
  present: boolean
}

/** What the public sign-up page may know about a cohort. */
export interface OpenCohort {
  _id: string
  name: string
  type: CohortType
  description?: string
  startDate: string
  endDate: string
  registrationEndDate?: string
  maxParticipants: number
  currentParticipants: number
  venue?: string
  meetingDays?: string
  meetingTime?: string
  cost: number
  campus: { name: string; slug: string } | null
  full: boolean
}

export interface SignUp {
  firstName: string
  lastName: string
  email: string
  phone: string
  emergencyContact?: string
  emergencyPhone?: string
  medicalNotes?: string
}

type Page<T> = { data: T[]; total: number; page: number; limit: number }
const data = <T,>(r: any): T => (r as any).data
const clean = (o: Record<string, any>) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '' && v !== null))

const base = '/workers-training'

/** The name to show for a trainee: the member's, or what they typed on the form. */
export const nameOf = (t: Pick<Trainee, 'member' | 'applicant'>) => {
  const p = t.member || t.applicant
  return p ? `${p.firstName} ${p.lastName}`.trim() : 'Unknown'
}

/** Places left, or null when the cohort has no limit. */
export const placesLeft = (c: Pick<Cohort, 'maxParticipants' | 'currentParticipants'>) =>
  c.maxParticipants > 0 ? Math.max(c.maxParticipants - c.currentParticipants, 0) : null

// The public page must work without a session, so it does not use the
// signed-in client (which redirects to the login page on a 401).
const open = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1' })

export const trainingService = {
  summary: async (branch: string) => data<TrainingSummary>(await apiService.get(`${base}/cohorts/summary`, { params: { branch } })),

  cohorts: async (
    branch: string,
    params: { search?: string; show?: 'current' | 'past'; status?: CohortStage; page?: number; limit?: number },
  ) => (await apiService.get(`${base}/cohorts`, { params: clean({ branch, ...params }) })) as unknown as Page<Cohort>,
  cohort: async (id: string) => data<Cohort>(await apiService.get(`${base}/cohorts/${id}`)),
  createCohort: async (branch: string, body: CohortInput) =>
    data<Cohort>(await apiService.post(`${base}/cohorts`, clean(body), { params: { branch } })),
  /** Blanks are sent as null so a cleared field is really cleared. */
  updateCohort: async (id: string, body: Partial<CohortInput>) => data<Cohort>(await apiService.patch(`${base}/cohorts/${id}`, body)),
  setStage: async (id: string, status: CohortStage) => data<Cohort>(await apiService.patch(`${base}/cohorts/${id}/status`, { status })),
  removeCohort: async (id: string) => data<{ archived: boolean }>(await apiService.delete(`${base}/cohorts/${id}`)),

  addClass: async (id: string, body: { title: string; date: string }) =>
    data<Cohort>(await apiService.post(`${base}/cohorts/${id}/sessions`, body)),
  updateClass: async (id: string, classId: string, body: { title: string; date: string }) =>
    data<Cohort>(await apiService.patch(`${base}/cohorts/${id}/sessions/${classId}`, body)),
  removeClass: async (id: string, classId: string) => data<Cohort>(await apiService.delete(`${base}/cohorts/${id}/sessions/${classId}`)),
  register: async (id: string, classId: string) =>
    data<{ session: CohortClass; people: RegisterRow[] }>(await apiService.get(`${base}/cohorts/${id}/sessions/${classId}/register`)),
  saveRegister: async (id: string, classId: string, present: string[]) =>
    data<{ presentCount: number }>(await apiService.put(`${base}/cohorts/${id}/sessions/${classId}/attendance`, { present })),
  completeQualified: async (id: string) =>
    data<{ completed: number; stillInTraining: number }>(await apiService.post(`${base}/cohorts/${id}/complete`)),

  trainees: async (
    branch: string,
    params: { cohort?: string; status?: TraineeStatus; show?: 'unplaced' | 'unlinked'; search?: string; page?: number; limit?: number },
  ) => (await apiService.get(`${base}/trainees`, { params: clean({ branch, ...params }) })) as unknown as Page<Trainee>,
  trainee: async (id: string) => data<TraineeDetail>(await apiService.get(`${base}/trainees/${id}`)),
  enrol: async (cohort: string, members: string[]) =>
    data<{ enrolled: number; skipped: number }>(await apiService.post(`${base}/trainees/enroll`, { cohort, members })),
  updateTrainee: async (id: string, body: { status?: TraineeStatus; dropoutReason?: string | null; notes?: string | null }) =>
    data<TraineeDetail>(await apiService.patch(`${base}/trainees/${id}`, body)),
  link: async (id: string, member: string) => data<TraineeDetail>(await apiService.patch(`${base}/trainees/${id}/link`, { member })),
  place: async (id: string, unitId: string) => data<TraineeDetail>(await apiService.patch(`${base}/trainees/${id}/assign-unit`, { unitId })),
  removeTrainee: async (id: string) => apiService.delete(`${base}/trainees/${id}`),

  // Public
  openCohorts: async (campus?: string) => {
    const r = await open.get(`${base}/cohorts/open`, { params: clean({ campus }) })
    return (r.data?.data ?? r.data) as OpenCohort[]
  },
  signUp: async (cohortId: string, person: SignUp) => {
    const r = await open.post(`${base}/trainees/public-enrollment`, { cohortId, trainees: [clean(person)] })
    return (r.data?.data ?? r.data) as { successful: unknown[]; failed: { error: string }[] }
  },
}
