import { apiService } from './api'

export enum ServiceType {
  SUNDAY_SERVICE = 'sunday_service',
  BIBLE_STUDY = 'bible_study',
  WORKERS_MEETING = 'workers_meeting',
  SPECIAL_EVENT = 'special_event',
  SUNDAY_FIRST_SERVICE = 'sunday_first_service',
  SUNDAY_SECOND_SERVICE = 'sunday_second_service',
  MIDWEEK_SERVICE = 'midweek_service',
  FRIDAY_VIGIL = 'friday_vigil',
  SPECIAL_SERVICE = 'special_service',
  YOUTH_SERVICE = 'youth_service',
  CHILDREN_SERVICE = 'children_service',
  DISTRICT_MEETING = 'district_meeting',
  UNIT_MEETING = 'unit_meeting',
  OTHER = 'other',
}

export const SERVICE_TYPE_LABELS: Record<string, string> = {
  [ServiceType.SUNDAY_SERVICE]: 'Sunday Service',
  [ServiceType.BIBLE_STUDY]: 'Bible Study',
  [ServiceType.WORKERS_MEETING]: 'Workers Meeting',
  [ServiceType.SPECIAL_EVENT]: 'Special Event',
  [ServiceType.OTHER]: 'Others',
  [ServiceType.SUNDAY_FIRST_SERVICE]: 'Sunday 1st Service',
  [ServiceType.SUNDAY_SECOND_SERVICE]: 'Sunday 2nd Service',
  [ServiceType.MIDWEEK_SERVICE]: 'Midweek Service',
  [ServiceType.FRIDAY_VIGIL]: 'Friday Vigil',
  [ServiceType.SPECIAL_SERVICE]: 'Special Service',
  [ServiceType.YOUTH_SERVICE]: 'Youth Service',
  [ServiceType.CHILDREN_SERVICE]: 'Children Service',
  [ServiceType.DISTRICT_MEETING]: 'District Meeting',
  [ServiceType.UNIT_MEETING]: 'Unit Meeting',
}

export const CREATE_SERVICE_TYPES: { value: ServiceType; label: string }[] = [
  { value: ServiceType.SUNDAY_SERVICE, label: SERVICE_TYPE_LABELS[ServiceType.SUNDAY_SERVICE] },
  { value: ServiceType.SUNDAY_FIRST_SERVICE, label: SERVICE_TYPE_LABELS[ServiceType.SUNDAY_FIRST_SERVICE] },
  { value: ServiceType.SUNDAY_SECOND_SERVICE, label: SERVICE_TYPE_LABELS[ServiceType.SUNDAY_SECOND_SERVICE] },
  { value: ServiceType.BIBLE_STUDY, label: SERVICE_TYPE_LABELS[ServiceType.BIBLE_STUDY] },
  { value: ServiceType.MIDWEEK_SERVICE, label: SERVICE_TYPE_LABELS[ServiceType.MIDWEEK_SERVICE] },
  { value: ServiceType.FRIDAY_VIGIL, label: SERVICE_TYPE_LABELS[ServiceType.FRIDAY_VIGIL] },
  { value: ServiceType.WORKERS_MEETING, label: SERVICE_TYPE_LABELS[ServiceType.WORKERS_MEETING] },
  { value: ServiceType.YOUTH_SERVICE, label: SERVICE_TYPE_LABELS[ServiceType.YOUTH_SERVICE] },
  { value: ServiceType.CHILDREN_SERVICE, label: SERVICE_TYPE_LABELS[ServiceType.CHILDREN_SERVICE] },
  { value: ServiceType.DISTRICT_MEETING, label: SERVICE_TYPE_LABELS[ServiceType.DISTRICT_MEETING] },
  { value: ServiceType.UNIT_MEETING, label: SERVICE_TYPE_LABELS[ServiceType.UNIT_MEETING] },
  { value: ServiceType.SPECIAL_EVENT, label: SERVICE_TYPE_LABELS[ServiceType.SPECIAL_EVENT] },
  { value: ServiceType.SPECIAL_SERVICE, label: SERVICE_TYPE_LABELS[ServiceType.SPECIAL_SERVICE] },
  { value: ServiceType.OTHER, label: SERVICE_TYPE_LABELS[ServiceType.OTHER] },
]

export interface AttendanceRecord {
  _id: string
  member: {
    _id: string
    firstName: string
    lastName: string
    email?: string
    phone?: string
    profilePicture?: string
  }
  branch: string
  serviceDate: string
  serviceType: ServiceType
  status: 'present' | 'late' | 'absent'
  checkInMethod: 'qr' | 'manual' | 'app' | 'import'
  checkInTime?: string
  checkedInBy?: { _id: string; firstName: string; lastName: string }
  notes?: string
  createdAt: string
}

export interface MemberAttendanceRecord {
  _id: string
  serviceDate: string
  serviceType: string
  serviceTitle?: string | null
  status: 'present' | 'late' | 'absent'
  checkInMethod?: string
  checkInTime?: string
}

export interface AttendanceStats {
  totalRecords: number
  uniqueMembers: number
  byServiceType: { _id: string; count: number }[]
  byStatus: { _id: string; count: number }[]
}

export interface BulkCheckInResult {
  created: number
  skipped: number
}

export interface QrCheckInResult {
  member: { firstName: string; lastName: string }
  alreadyCheckedIn: boolean
}

class ServiceAttendanceService {
  async checkIn(data: {
    member: string
    serviceDate: string
    serviceType: ServiceType
    status?: 'present' | 'late'
    checkInMethod?: string
    branch?: string
    notes?: string
  }): Promise<AttendanceRecord> {
    const response = await apiService.post<{ data: AttendanceRecord }>(
      '/service-attendance',
      data,
    )
    return (response as any).data
  }

  async bulkCheckIn(data: {
    memberIds: string[]
    serviceDate: string
    serviceType: ServiceType
    checkInMethod?: string
  }): Promise<BulkCheckInResult> {
    const response = await apiService.post<{ data: BulkCheckInResult }>(
      '/service-attendance/bulk',
      data,
    )
    return (response as any).data
  }

  async qrCheckIn(data: {
    identifier: string
    serviceDate: string
    serviceType: ServiceType
    branch: string
    notes?: string
  }): Promise<QrCheckInResult> {
    const response = await apiService.post<{ data: QrCheckInResult }>(
      '/service-attendance/qr-check-in',
      data,
    )
    return (response as any).data
  }

  async getServiceSessions(params?: {
    branch?: string
    limit?: number
    page?: number
  }): Promise<{
    data: {
      serviceDate: string
      serviceType: ServiceType
      serviceTitle: string | null
      totalCheckedIn: number
      totalPresent: number
      totalLate: number
      totalAbsent: number
      total: number
      lastCheckIn: string | null
    }[]
    total: number
    page: number
    limit: number
  }> {
    const response = await apiService.get<any>('/service-attendance/sessions', { params })
    return response as any
  }

  async getAttendance(params?: {
    serviceType?: ServiceType
    startDate?: string
    endDate?: string
    page?: number
    limit?: number
  }): Promise<{ data: AttendanceRecord[]; total: number; page: number; limit: number }> {
    const response = await apiService.get<any>('/service-attendance', { params })
    return (response as any)
  }

  async getServiceAttendees(
    date: string,
    serviceType: ServiceType,
    branch?: string,
  ): Promise<AttendanceRecord[]> {
    const params: Record<string, string> = { date, serviceType }
    if (branch) params.branch = branch
    const response = await apiService.get<{ data: AttendanceRecord[] }>(
      '/service-attendance/service',
      { params },
    )
    return (response as any).data
  }

  /** One member's attendance records, newest first. */
  async getMemberHistory(
    memberId: string,
    params?: { startDate?: string; endDate?: string; limit?: number; page?: number },
  ): Promise<{ data: MemberAttendanceRecord[]; total: number }> {
    const response = await apiService.get<any>(`/service-attendance/member/${memberId}`, { params })
    const r = response as any
    return { data: Array.isArray(r?.data) ? r.data : [], total: Number(r?.total) || 0 }
  }

  async getStats(startDate?: string, endDate?: string, branch?: string): Promise<AttendanceStats> {
    const params: Record<string, string> = {}
    if (branch) params.branch = branch
    if (startDate) params.startDate = startDate
    if (endDate) params.endDate = endDate
    const response = await apiService.get<{ data: AttendanceStats }>(
      '/service-attendance/stats',
      { params: Object.keys(params).length ? params : undefined },
    )
    return (response as any).data
  }

  async markAbsentees(data: {
    serviceDate: string
    serviceType: ServiceType
    branch?: string
  }): Promise<{ marked: number }> {
    const response = await apiService.post<{ data: { marked: number } }>(
      '/service-attendance/mark-absent',
      data,
    )
    return (response as any).data
  }

  async getGroupMeetingOverview(branch?: string): Promise<{
    groups: {
      _id: string
      name: string
      type: string
      memberCount: number
      leader: string | null
      totalMeetings: number
      lastMeetingDate: string | null
      avgAttendanceRate: number
    }[]
    uniqueMemberCount: number
  }> {
    const params: Record<string, string> = {}
    if (branch) params.branch = branch
    const response = await apiService.get<any>('/service-attendance/group-meeting/overview', {
      params: Object.keys(params).length ? params : undefined,
    })
    const payload = (response as any)?.data
    // The API returns a bare [] when the branch has no districts/units,
    // otherwise { groups, uniqueMemberCount }. Normalise both shapes.
    if (Array.isArray(payload)) {
      return { groups: payload, uniqueMemberCount: 0 }
    }
    return {
      groups: Array.isArray(payload?.groups) ? payload.groups : [],
      uniqueMemberCount: Number(payload?.uniqueMemberCount) || 0,
    }
  }

  async recordGroupMeeting(data: {
    groupId: string
    meetingDate: string
    presentMemberIds: string[]
    notes?: string
    serviceType?: string
  }): Promise<{ present: number; absent: number; skipped: number }> {
    const response = await apiService.post<{
      data: { present: number; absent: number; skipped: number }
    }>('/service-attendance/group-meeting', data)
    return (response as any).data
  }

  async getGroupMeetingHistory(
    groupId: string,
    limit = 10,
  ): Promise<{ date: string; serviceType?: string; present: number; absent: number; total: number; rate: number }[]> {
    const response = await apiService.get<{
      data: { date: string; serviceType?: string; present: number; absent: number; total: number; rate: number }[]
    }>(`/service-attendance/group-meeting/${groupId}/history`, {
      params: { limit: String(limit) },
    })
    const payload = (response as any)?.data
    return Array.isArray(payload) ? payload : []
  }

  async getApplicableSchedules(groupId: string): Promise<ApplicableSchedule[]> {
    const response = await apiService.get<{ data: ApplicableSchedule[] }>(
      `/service-attendance/group/${groupId}/applicable-schedules`,
    )
    return (response as any).data || []
  }

  async publicVerifyLeader(email: string, password: string): Promise<{
    leader: { _id: string; firstName: string; lastName: string }
    groups: {
      _id: string
      name: string
      type: string
      members: { _id: string; firstName: string; lastName: string }[]
    }[]
  }> {
    const response = await apiService.post<any>(
      '/service-attendance/public/verify-leader',
      { email, password },
    )
    return (response as any).data
  }

  async publicRecordGroupMeeting(data: {
    email: string
    password: string
    groupId: string
    meetingDate: string
    presentMemberIds: string[]
    notes?: string
  }): Promise<{ present: number; absent: number; skipped: number }> {
    const response = await apiService.post<any>(
      '/service-attendance/public/group-meeting',
      data,
    )
    return (response as any).data
  }

  async deleteRecord(id: string): Promise<void> {
    await apiService.delete(`/service-attendance/${id}`)
  }

  async getRecentActivity(params?: {
    branch?: string
    limit?: number
    page?: number
    filter?: 'all' | 'services' | 'meetings'
  }): Promise<{
    data: {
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
    }[]
    total: number
    page: number
    limit: number
  }> {
    const response = await apiService.get<any>('/service-attendance/activity', { params })
    return response as any
  }

  async getTrends(params?: {
    serviceType?: string
    months?: number
    branch?: string
  }): Promise<{ year: number; month: number; week: number; uniqueMembers: number; totalCheckIns: number }[]> {
    const response = await apiService.get<any>('/service-attendance/trends', { params })
    return (response as any).data
  }

  // ─── Service Schedules ──────────────────────────────────────

  async getSchedules(params?: { scope?: string; branch?: string }): Promise<ServiceScheduleItem[]> {
    const response = await apiService.get<{ data: ServiceScheduleItem[] }>(
      '/service-attendance/schedules',
      { params },
    )
    return (response as any).data
  }

  async getAllSchedules(params?: { scope?: string; branch?: string }): Promise<ServiceScheduleItem[]> {
    const response = await apiService.get<{ data: ServiceScheduleItem[] }>(
      '/service-attendance/schedules/all',
      { params },
    )
    const result = (response as any).data ?? (response as any)
    return Array.isArray(result) ? result : []
  }

  async createSchedule(data: {
    name: string
    scope: string
    branch?: string
    group?: string
    dayOfWeek: string
    time: string
    frequency: string
    attendanceWindowHours?: number
  }): Promise<ServiceScheduleItem> {
    const response = await apiService.post<{ data: ServiceScheduleItem }>(
      '/service-attendance/schedules',
      data,
    )
    return (response as any).data
  }

  async updateSchedule(id: string, data: Partial<{
    name: string
    dayOfWeek: string
    time: string
    frequency: string
    attendanceWindowHours: number
    isActive: boolean
  }>): Promise<ServiceScheduleItem> {
    const response = await apiService.patch<{ data: ServiceScheduleItem }>(
      `/service-attendance/schedules/${id}`,
      data,
    )
    return (response as any).data
  }

  async deleteSchedule(id: string): Promise<void> {
    await apiService.delete(`/service-attendance/schedules/${id}`)
  }

  // ─── Schedule Approval (Admin) ──────────────────────────────

  async approveSchedule(id: string): Promise<ServiceScheduleItem> {
    const response = await apiService.patch<{ data: ServiceScheduleItem }>(
      `/service-attendance/schedules/${id}/approve`,
      {},
    )
    return (response as any).data
  }

  async rejectSchedule(id: string, reason?: string): Promise<ServiceScheduleItem> {
    const response = await apiService.patch<{ data: ServiceScheduleItem }>(
      `/service-attendance/schedules/${id}/reject`,
      { reason },
    )
    return (response as any).data
  }

  // ─── Leader schedule proposals (authenticated) ─────────────

  async getMyGroups(): Promise<{ _id: string; name: string; type: string; branch?: { _id: string; name: string } }[]> {
    const response = await apiService.get<any>('/service-attendance/my-groups')
    return (response as any).data || []
  }

  async getMySchedules(): Promise<ServiceScheduleItem[]> {
    const response = await apiService.get<any>('/service-attendance/my-schedules')
    return (response as any).data || []
  }

  async proposeSchedule(data: {
    groupId: string
    name: string
    dayOfWeek: string
    time: string
    frequency: string
    attendanceWindowHours?: number
  }): Promise<ServiceScheduleItem> {
    const response = await apiService.post<{ data: ServiceScheduleItem }>(
      '/service-attendance/schedules/propose',
      data,
    )
    return (response as any).data
  }

  async leaderUpdateSchedule(id: string, data: {
    name?: string
    dayOfWeek?: string
    time?: string
    frequency?: string
    attendanceWindowHours?: number
  }): Promise<ServiceScheduleItem> {
    const response = await apiService.patch<{ data: ServiceScheduleItem }>(
      `/service-attendance/schedules/${id}/leader-update`,
      data,
    )
    return (response as any).data
  }

  // ─── Public: email-only leader flow ──────────────────────────

  async publicVerifyLeaderByEmail(email: string): Promise<{
    leader: { _id: string; firstName: string; lastName: string }
    groups: {
      _id: string
      name: string
      type: string
      members: { _id: string; firstName: string; lastName: string }[]
    }[]
    activeMeetings: ActiveMeeting[]
  }> {
    const response = await apiService.post<any>(
      '/service-attendance/public/verify-leader-email',
      { email },
    )
    return (response as any).data
  }

  async publicRecordScheduledAttendance(data: {
    email: string
    scheduleId: string
    groupId: string
    presentMemberIds: string[]
    notes?: string
  }): Promise<{ present: number; absent: number; skipped: number }> {
    const response = await apiService.post<any>(
      '/service-attendance/public/scheduled-attendance',
      data,
    )
    return (response as any).data
  }
}

export interface ServiceScheduleItem {
  _id: string
  name: string
  scope: 'global' | 'branch' | 'group'
  branch?: { _id: string; name: string }
  group?: { _id: string; name: string; type: string }
  dayOfWeek: string
  time: string
  frequency: string
  attendanceWindowHours: number
  isActive: boolean
  status?: 'pending' | 'approved' | 'rejected'
  proposedBy?: { _id: string; firstName: string; lastName: string }
  approvedBy?: { _id: string; firstName: string; lastName: string }
  rejectionReason?: string
  createdAt: string
}

export interface ActiveMeeting {
  scheduleId: string
  scheduleName: string
  scope: string
  meetingDate: string
  meetingTime: string
  deadlineAt: string
  remainingMs: number
  applicableGroupIds: string[]
}

export interface ApplicableSchedule {
  _id: string
  name: string
  scope: 'global' | 'branch' | 'group'
  dayOfWeek: string
  time: string
  frequency: string
  attendanceWindowHours?: number
}

export const serviceAttendanceService = new ServiceAttendanceService()
