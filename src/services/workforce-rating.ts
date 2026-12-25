import { apiService } from './api'

export interface WorkforceRatingItem {
  _id: string
  commitment: number
  character: number
  competence: number
  overallRating: number
  commitmentNote?: string
  characterNote?: string
  competenceNote?: string
  notes?: string
}

export interface GroupMemberWithRating {
  _id: string
  firstName: string
  lastName: string
  email?: string
  profilePicture?: string
  membershipStatus?: string
  isActive: boolean
  weeksPresent: number
  weeksExpected: number
  rating: WorkforceRatingItem | null
}

export interface RatingHistoryPeriod {
  month: number
  year: number
  totalRated: number
  avgCommitment: number | null
  avgCharacter: number | null
  avgCompetence: number | null
  avgOverall: number | null
}

export interface AdminGroupOverview {
  _id: string
  name: string
  type: string
  branch?: { _id: string; name: string }
  memberCount: number
  leader: { _id: string; firstName: string; lastName: string } | null
  currentMonth: { month: number; year: number }
  totalRated: number
  avgCommitment: number | null
  avgCharacter: number | null
  avgCompetence: number | null
  avgOverall: number | null
}

class WorkforceRatingService {
  async getMyGroups(): Promise<
    { _id: string; name: string; type: string; branch?: { _id: string; name: string } }[]
  > {
    const response = await apiService.get<any>('/workforce-rating/my-groups')
    return (response as any).data || []
  }

  async getGroupMembers(
    groupId: string,
    month: number,
    year: number,
  ): Promise<GroupMemberWithRating[]> {
    const response = await apiService.get<any>(
      `/workforce-rating/group/${groupId}/members`,
      { params: { month: String(month), year: String(year) } },
    )
    return (response as any).data || []
  }

  async rateMember(data: {
    memberId: string
    groupId: string
    month: number
    year: number
    commitment: number
    character: number
    competence: number
    commitmentNote?: string
    characterNote?: string
    competenceNote?: string
    notes?: string
  }): Promise<any> {
    const response = await apiService.post<any>('/workforce-rating/rate', data)
    return (response as any).data
  }

  async bulkRate(data: {
    groupId: string
    month: number
    year: number
    ratings: {
      memberId: string
      commitment: number
      character: number
      competence: number
      commitmentNote?: string
      characterNote?: string
      competenceNote?: string
      notes?: string
    }[]
  }): Promise<{ rated: number }> {
    const response = await apiService.post<any>('/workforce-rating/bulk-rate', data)
    return (response as any).data
  }

  async getGroupHistory(
    groupId: string,
    months?: number,
  ): Promise<RatingHistoryPeriod[]> {
    const params: Record<string, string> = {}
    if (months) params.months = String(months)
    const response = await apiService.get<any>(
      `/workforce-rating/group/${groupId}/history`,
      { params },
    )
    return (response as any).data || []
  }

  async getAdminOverview(branch?: string): Promise<AdminGroupOverview[]> {
    const params: Record<string, string> = {}
    if (branch) params.branch = branch
    const response = await apiService.get<any>('/workforce-rating/admin/overview', { params })
    return (response as any).data || []
  }

  async getMemberHistory(
    memberId: string,
    groupId?: string,
  ): Promise<any[]> {
    const params: Record<string, string> = {}
    if (groupId) params.groupId = groupId
    const response = await apiService.get<any>(
      `/workforce-rating/member/${memberId}/history`,
      { params },
    )
    return (response as any).data || []
  }
}

export const workforceRatingService = new WorkforceRatingService()
