import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios'
import type { ApiError } from '../types'
import { useAppStore } from '@/store'
import { showToast } from '@/utils/toast'

class ApiService {
  private client: AxiosInstance
  private isRedirecting = false

  constructor(baseURL: string = import.meta.env.VITE_API_BASE_URL || '/api/v1') {
    this.client = axios.create({
      baseURL,
      timeout: 30000, // Increased timeout
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      withCredentials: false, // Explicitly set for CORS
    })

    this.setupInterceptors()
  }

  private setupInterceptors() {
    this.client.interceptors.request.use(
      (config) => {
        // Start loading indicator
        const store = useAppStore.getState()
        store.startApiLoading()

        const token = localStorage.getItem('auth_token') || localStorage.getItem('token')
        if (token) {
          config.headers.Authorization = `Bearer ${token}`
        }

        // Add branch filter to GET requests if a branch is selected
        // This applies automatic branch filtering for users with branches:view-all permission
        if (config.method?.toLowerCase() === 'get' && store.selectedBranch) {
          const url = new URL(config.url || '', config.baseURL || window.location.origin)
          // Only add branchId if not already present in the URL
          if (!url.searchParams.has('branchId')) {
            config.params = {
              ...config.params,
              branchId: store.selectedBranch._id,
            }
          }
        }

        return config
      },
      (error) => {
        // Stop loading on request error
        useAppStore.getState().stopApiLoading()
        return Promise.reject(error)
      }
    )

    this.client.interceptors.response.use(
      (response) => {
        // Stop loading on successful response
        useAppStore.getState().stopApiLoading()
        return response
      },
      (error) => {
        // Stop loading on error response
        useAppStore.getState().stopApiLoading()
        const apiError: ApiError = {
          message: error.response?.data?.message || error.message || 'An error occurred',
          code: error.response?.data?.code || error.response?.status,
          details: error.response?.data?.error || error.response?.data?.details,
        }

        // Enhanced network error handling
        if (error.code === 'NETWORK_ERROR' || error.message === 'Network Error' || error.code === 'ERR_NETWORK') {
          // Only use generic message if there's no backend error message
          if (!error.response?.data?.message && !error.response?.data?.error) {
            apiError.message = 'Unable to connect to server. Please check your internet connection or try again later.'
          }
          apiError.code = 'NETWORK_ERROR'

        }

        if (error.response?.status === 401) {
          const currentPath = window.location.pathname
          const isLoginRequest = error.config?.url?.includes('/auth/login')
          const isAuthRequest = error.config?.url?.includes('/auth/')

          // If in GIS test mode and session expired, reset to prod API
          // so the login page talks to the real server.
          if (localStorage.getItem('gis_test_mode') === 'true' && !isLoginRequest) {
            localStorage.removeItem('gis_test_mode')
            localStorage.removeItem('auth_token')
            localStorage.removeItem('token')
            localStorage.removeItem('auth_permissions')
            localStorage.removeItem('gis_prod_token')
            const prodUrl = import.meta.env.VITE_API_BASE_URL || '/api/v1'
            this.client.defaults.baseURL = prodUrl
            window.location.href = '/login'
            return Promise.reject(apiError)
          }

          // Pages that work without a login. Matched on whole path segments so
          // that admin pages such as /store/orders are not treated as public.
          const publicFirstSegments = [
            'update-profile', 'visitor-registration', 'requisition', 'requisition-action',
            'requisition-result', 'event-registration', 'event-testimony', 'event-feedback',
            'check-in', 'meeting-attendance', 'docs', 'workers-training-registration',
          ]
          const adminStoreSegments = ['products', 'orders', 'coupons']
          const [firstSegment = '', secondSegment = ''] = currentPath.split('/').filter(Boolean)
          const isPublicPage =
            publicFirstSegments.includes(firstSegment) ||
            (firstSegment === 'store' && !adminStoreSegments.includes(secondSegment))
          const authPages = ['/login', '/forgot-password', '/reset-password', '/register']
          const isAuthPage = authPages.some((p) => currentPath === p || currentPath.startsWith(`${p}/`))

          if (!isAuthRequest && !isLoginRequest && !isPublicPage && !isAuthPage && !this.isRedirecting) {
            const lastLoginAttempt = parseInt(localStorage.getItem('lastLoginAttempt') || '0')
            const timeSinceLogin = Date.now() - lastLoginAttempt

            // Ignore 401s in the first seconds after a login (requests sent with the old token)
            if (timeSinceLogin > 10000) {
              this.isRedirecting = true
              // The session is no longer valid: clear it so the app cannot keep
              // showing cached data, then send the user to sign in again.
              localStorage.removeItem('auth_token')
              localStorage.removeItem('token')
              localStorage.removeItem('auth_permissions')
              localStorage.removeItem('cached_permissions')
              localStorage.removeItem('cached_member')
              localStorage.removeItem('require_password_change')
              try {
                // Sign-in always lands on live, so a preview page is not worth
                // returning to: its records do not exist there.
                if (localStorage.getItem('gis_test_mode') !== 'true') {
                  sessionStorage.setItem('post_login_redirect', currentPath + window.location.search)
                }
              } catch {
                // Storage unavailable: the user simply lands on the dashboard after login
              }
              showToast.warning('Session expired. Redirecting to login…')
              setTimeout(() => {
                window.location.href = '/login'
              }, 1500)
            }
          }
        }

        return Promise.reject(apiError)
      }
    )
  }

  async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.client.get(url, config)
    return response.data
  }

  async post<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.client.post(url, data, config)
    return response.data
  }

  async put<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.client.put(url, data, config)
    return response.data
  }

  async patch<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.client.patch(url, data, config)
    return response.data
  }

  async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.client.delete(url, config)
    return response.data
  }

  switchBaseUrl(newBaseUrl: string) {
    this.client.defaults.baseURL = newBaseUrl
  }

  getBaseUrl(): string {
    return this.client.defaults.baseURL || ''
  }
}

export const apiService = new ApiService()
