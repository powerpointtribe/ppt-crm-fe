import { apiService } from './api'
import { transformPaginatedResponse, transformSingleResponse } from '../utils/apiResponseTransform'
import type { Member } from '../types'

// Re-export Member for backward compatibility
export type { Member }

export interface LoginCredentials {
  email: string
  password: string
}

export interface LoginResponse {
  access_token: string
  member: Member
  isFirstLogin?: boolean
  requirePasswordChange?: boolean
}

export interface CreateMemberData {
  firstName: string
  lastName: string
  email: string
  phone: string
  password: string
  dateOfBirth: string
  gender: 'male' | 'female'
  maritalStatus?: 'single' | 'married' | 'divorced' | 'widowed'
  address?: Member['address']
  branch: string // Required - every member must belong to a branch
  systemRoles?: string[]
  unitType?: string
  district?: string
  unit?: string
  membershipStatus?: string
  dateJoined?: string
}

export interface UpdateMemberData extends Partial<Omit<CreateMemberData, 'password'>> {
  isActive?: boolean
}

export interface MemberSearchParams {
  page?: number
  limit?: number
  search?: string
  membershipStatus?: string
  gender?: 'male' | 'female'
  maritalStatus?: string
  branchId?: string
  districtId?: string
  unitId?: string
  unitType?: string
  systemRole?: string
  leadershipRole?: 'unit_head' | 'district_pastor' | 'ministry_director'
  ministry?: string
  dateJoinedFrom?: string
  dateJoinedTo?: string
  minAge?: number
  maxAge?: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  hasDistrict?: boolean
  birthdayMonth?: number
  hasPermission?: string
}

export interface PaginatedResponse<T> {
  items: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    hasPrev: boolean
  }
}

export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
  timestamp: string
}

export const membersService = {
  // Authentication methods
  login: async (credentials: LoginCredentials): Promise<LoginResponse> => {
    const response = await apiService.post<ApiResponse<LoginResponse>>('/auth/login', credentials)
    return transformSingleResponse<LoginResponse>(response) as LoginResponse
  },

  register: async (_data: CreateMemberData): Promise<LoginResponse> => {
    throw new Error('Registration is disabled. Access is by invitation only.');
  },

  getProfile: async (): Promise<Member> => {
    const response = await apiService.get<ApiResponse<Member>>('/members/my-profile')
    return transformSingleResponse<Member>(response) as Member
  },

  saveLastRoute: async (route: string): Promise<void> => {
    await apiService.patch('/auth/last-route', { route })
  },

  getAccessibleModules: async (): Promise<{ modules: string[] }> => {
    const response = await apiService.get<ApiResponse<{ modules: string[] }>>('/members/accessible-modules')
    return transformSingleResponse(response) as { modules: string[] }
  },

  // Member management methods
  getMembers: async (params?: MemberSearchParams): Promise<PaginatedResponse<Member>> => {
    const response = await apiService.get<ApiResponse<any>>('/members', { params })
    return transformPaginatedResponse<Member>(response)
  },

  getMemberById: async (id: string): Promise<Member> => {
    const response = await apiService.get<ApiResponse<Member>>(`/members/${id}`)
    return transformSingleResponse<Member>(response) as Member
  },

  createMember: async (data: CreateMemberData): Promise<Member> => {
    const response = await apiService.post<ApiResponse<Member>>('/members', data)
    return transformSingleResponse<Member>(response) as Member
  },

  updateMember: async (id: string, data: UpdateMemberData): Promise<Member> => {
    const response = await apiService.patch<ApiResponse<Member>>(`/members/${id}`, data)
    return transformSingleResponse<Member>(response) as Member
  },

  deleteMember: async (id: string): Promise<void> => {
    await apiService.delete<ApiResponse<void>>(`/members/${id}`)
  },

  bulkDeleteMembers: async (ids: string[]): Promise<{ requested: number; deleted: number }> => {
    const response = await apiService.post<ApiResponse<{ requested: number; deleted: number }>>('/members/bulk-delete', { ids })
    return transformSingleResponse<{ requested: number; deleted: number }>(response) as { requested: number; deleted: number }
  },

  // Access control methods
  assignRole: async (id: string, roleData: { roleId: string }): Promise<Member> => {
    const response = await apiService.patch<ApiResponse<Member>>(`/members/${id}/assign-role`, roleData)
    return transformSingleResponse<Member>(response) as Member
  },

  addRole: async (id: string, roleId: string): Promise<Member> => {
    const response = await apiService.post<ApiResponse<Member>>(`/members/${id}/roles`, { roleId })
    return transformSingleResponse<Member>(response) as Member
  },

  removeRole: async (id: string, roleId: string): Promise<Member> => {
    const response = await apiService.delete<ApiResponse<Member>>(`/members/${id}/roles/${roleId}`)
    return transformSingleResponse<Member>(response) as Member
  },

  getScopedEvents: async (id: string): Promise<string[]> => {
    const response = await apiService.get<string[]>(`/members/${id}/scoped-events`)
    return (response as any) || []
  },

  setScopedEvents: async (id: string, eventIds: string[]): Promise<Member> => {
    const response = await apiService.put<ApiResponse<Member>>(`/members/${id}/scoped-events`, { eventIds })
    return transformSingleResponse<Member>(response) as Member
  },

  getScopedProducts: async (id: string): Promise<string[]> => {
    const response = await apiService.get<string[]>(`/members/${id}/scoped-products`)
    return (response as any) || []
  },

  setScopedProducts: async (id: string, productIds: string[]): Promise<Member> => {
    const response = await apiService.put<ApiResponse<Member>>(`/members/${id}/scoped-products`, { productIds })
    return transformSingleResponse<Member>(response) as Member
  },

  assignUnit: async (id: string, unitData: { unit: string; unitType: string; district?: string }): Promise<Member> => {
    const response = await apiService.patch<ApiResponse<Member>>(`/members/${id}/assign-unit`, unitData)
    return transformSingleResponse<Member>(response) as Member
  },

  // Filtered member access
  getMyDistrictMembers: async (params?: MemberSearchParams): Promise<PaginatedResponse<Member>> => {
    const response = await apiService.get<ApiResponse<any>>('/members/my-district', { params })
    return transformPaginatedResponse<Member>(response)
  },

  getMyUnitMembers: async (params?: MemberSearchParams): Promise<PaginatedResponse<Member>> => {
    const response = await apiService.get<ApiResponse<any>>('/members/my-unit', { params })
    return transformPaginatedResponse<Member>(response)
  },

  // Stats and analytics
  getMemberStats: async (branchId?: string, dateFrom?: string, dateTo?: string): Promise<any> => {
    const params: any = {}
    if (branchId) params.branchId = branchId
    if (dateFrom) params.dateFrom = dateFrom
    if (dateTo) params.dateTo = dateTo
    const response = await apiService.get<ApiResponse<any>>('/members/stats', { params: Object.keys(params).length > 0 ? params : undefined })
    return transformSingleResponse(response)
  },

  // Bulk operations
  bulkOperation: async (formData: FormData): Promise<any> => {
    const response = await apiService.post<ApiResponse<any>>('/members/bulk-operation', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
    return response.data?.data || response.data
  },

  getCSVTemplate: async (operationType: 'create' | 'update'): Promise<any> => {
    const response = await apiService.get<ApiResponse<any>>(`/members/csv-templates/${operationType}`)
    return response.data || response
  },

  // Activation/deactivation
  activateMember: async (id: string): Promise<Member> => {
    const response = await apiService.patch<ApiResponse<Member>>(`/members/${id}/activate`)
    return transformSingleResponse<Member>(response) as Member
  },

  deactivateMember: async (id: string): Promise<Member> => {
    const response = await apiService.patch<ApiResponse<Member>>(`/members/${id}/deactivate`)
    return transformSingleResponse<Member>(response) as Member
  },

  // Password management
  changePassword: async (currentPassword: string, newPassword: string): Promise<void> => {
    await apiService.post<ApiResponse<void>>('/auth/change-password', {
      currentPassword,
      newPassword
    })
  },

  resetPassword: async (id: string): Promise<{ temporaryPassword: string }> => {
    const response = await apiService.patch<ApiResponse<{ temporaryPassword: string }>>(`/members/${id}/reset-password`)
    return transformSingleResponse(response) as { temporaryPassword: string }
  },

  // Timeline/Activity endpoints
  getMemberTimeline: async (memberId: string, params?: { limit?: number; offset?: number }): Promise<{
    activities: any[];
    total: number;
  }> => {
    try {
      // apiService.get returns response.data directly, so 'response' IS the data
      const response = await apiService.get<{ activities: any[]; total: number }>(`/activity-tracker/members/${memberId}/timeline`, { params })

      // Handle both wrapped and unwrapped response formats
      const activities = response?.activities ?? (response as any)?.data?.activities ?? []
      const total = response?.total ?? (response as any)?.data?.total ?? 0


      return { activities, total }
    } catch (error) {
      return { activities: [], total: 0 }
    }
  },

  getMemberTimelineStatistics: async (memberId: string): Promise<{
    totalActivities: number;
    recentActivities: number;
    milestones: number;
    roleChanges: number;
    trainings: number;
    lastActivity: Date;
  }> => {
    try {
      // apiService.get returns response.data directly, so 'response' IS the data
      const response = await apiService.get<any>(`/activity-tracker/members/${memberId}/statistics`)

      // Handle both wrapped and unwrapped response formats
      const stats = response?.data || response

      return {
        totalActivities: stats?.totalActivities ?? 0,
        recentActivities: stats?.recentActivities ?? 0,
        milestones: stats?.milestones ?? 0,
        roleChanges: stats?.roleChanges ?? 0,
        trainings: stats?.trainings ?? 0,
        lastActivity: stats?.lastActivity || new Date(),
      }
    } catch (error) {
      return {
        totalActivities: 0,
        recentActivities: 0,
        milestones: 0,
        roleChanges: 0,
        trainings: 0,
        lastActivity: new Date(),
      }
    }
  },
}
