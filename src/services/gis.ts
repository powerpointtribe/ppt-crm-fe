import { apiService } from './api'
import type {
  GisDashboard,
  GisSnapshot,
  GisDistrictView,
  GisUnitView,
  GisDirectorateView,
  GisMemberJourney,
} from '@/types/gis'

interface CacheEntry<T> {
  data: T
  ts: number
}

const CACHE_TTL = 5 * 60 * 1000

class GisService {
  private cache = new Map<string, CacheEntry<any>>()

  private getCached<T>(key: string): T | null {
    const entry = this.cache.get(key)
    if (entry && Date.now() - entry.ts < CACHE_TTL) return entry.data
    if (entry) this.cache.delete(key)
    return null
  }

  private setCache<T>(key: string, data: T) {
    this.cache.set(key, { data, ts: Date.now() })
  }

  invalidate() {
    this.cache.clear()
  }

  async getDashboard(filters?: { branch?: string; startDate?: string; endDate?: string }): Promise<GisDashboard> {
    const cacheKey = `dashboard:${JSON.stringify(filters || {})}`
    const cached = this.getCached<GisDashboard>(cacheKey)
    if (cached) return cached

    const params: Record<string, string> = {}
    if (filters?.branch) params.branch = filters.branch
    if (filters?.startDate) params.startDate = filters.startDate
    if (filters?.endDate) params.endDate = filters.endDate
    const response = await apiService.get<{ data: GisDashboard }>('/gis/dashboard', {
      params: Object.keys(params).length ? params : undefined,
    })
    const data = (response as any).data
    this.setCache(cacheKey, data)
    return data
  }

  async getTrends(
    months = 6,
    period: 'weekly' | 'monthly' = 'weekly',
    branch?: string,
  ): Promise<GisSnapshot[]> {
    const cacheKey = `trends:${months}:${period}:${branch || ''}`
    const cached = this.getCached<GisSnapshot[]>(cacheKey)
    if (cached) return cached

    const params: Record<string, string> = { months: String(months), period }
    if (branch) params.branch = branch
    const response = await apiService.get<{ data: GisSnapshot[] }>('/gis/trends', { params })
    const data = (response as any).data
    this.setCache(cacheKey, data)
    return data
  }

  async getDistrictView(districtId: string): Promise<GisDistrictView> {
    const cacheKey = `district:${districtId}`
    const cached = this.getCached<GisDistrictView>(cacheKey)
    if (cached) return cached

    const response = await apiService.get<{ data: GisDistrictView }>(`/gis/district/${districtId}`)
    const data = (response as any).data
    this.setCache(cacheKey, data)
    return data
  }

  async getDirectorateView(directorateId: string): Promise<GisDirectorateView> {
    const cacheKey = `directorate:${directorateId}`
    const cached = this.getCached<GisDirectorateView>(cacheKey)
    if (cached) return cached

    const response = await apiService.get<{ data: GisDirectorateView }>(
      `/gis/directorate/${directorateId}`,
    )
    const data = (response as any).data
    this.setCache(cacheKey, data)
    return data
  }

  async getUnitView(unitId: string): Promise<GisUnitView> {
    const cacheKey = `unit:${unitId}`
    const cached = this.getCached<GisUnitView>(cacheKey)
    if (cached) return cached

    const response = await apiService.get<{ data: GisUnitView }>(`/gis/unit/${unitId}`)
    const data = (response as any).data
    this.setCache(cacheKey, data)
    return data
  }

  async getMemberJourney(memberId: string): Promise<GisMemberJourney> {
    const cacheKey = `journey:${memberId}`
    const cached = this.getCached<GisMemberJourney>(cacheKey)
    if (cached) return cached

    const response = await apiService.get<{ data: GisMemberJourney }>(
      `/gis/member/${memberId}/journey`,
    )
    const data = (response as any).data
    this.setCache(cacheKey, data)
    return data
  }
}

export const gisService = new GisService()
