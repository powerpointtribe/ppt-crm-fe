import { apiService } from '@/services/api'

const GIS_TEST_KEY = 'gis_test_mode'
const PROD_TOKEN_KEY = 'gis_prod_token'
const PROD_API_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1'
function deriveGisTestUrl(): string {
  if (import.meta.env.VITE_GIS_TEST_API_URL) return import.meta.env.VITE_GIS_TEST_API_URL
  if (PROD_API_URL.includes('localhost') || PROD_API_URL.match(/:\d+/)) {
    return PROD_API_URL.replace(/:\d+/, ':3001')
  }
  return PROD_API_URL.replace('becrm.', 'gis-api.')
}
const GIS_TEST_API_URL = deriveGisTestUrl()

const GIS_TEST_PASSWORD = 'GisTest2026!'

// Maps each tester's prod email → their pre-determined test account
const TESTER_ROLE_MAP: Record<string, { testEmail: string; role: string }> = {
  'gthankgod@gmail.com':        { testEmail: 'gis.superadmin@test.local',        role: 'Super Admin' },
  'igunborcomfort99@gmail.com':  { testEmail: 'gis.gia-lead@test.local',         role: 'GIA Lead' },
  'afolakejulianah@gmail.com':   { testEmail: 'gis.hobz-lead@test.local',        role: 'HOBz Lead' },
  'thepowerpointtribe@gmail.com':{ testEmail: 'gis.admin@test.local',            role: 'Admin' },
  'gossip4jesus@gmail.com':      { testEmail: 'gis.dir-discipleship@test.local', role: 'Ministry Director' },
  'blessingogunleye2@gmail.com': { testEmail: 'gis.dir-missions@test.local',     role: 'Ministry Director' },
  'arowele.ayomide@gmail.com':   { testEmail: 'gis.district-pastor@test.local',  role: 'District Pastor' },
}

export function isGisTestMode(): boolean {
  return localStorage.getItem(GIS_TEST_KEY) === 'true'
}

export function canAccessGisTest(email?: string): boolean {
  if (!email) return false
  return email.toLowerCase() in TESTER_ROLE_MAP
}

export function getTestAccount(prodEmail: string): { testEmail: string; password: string; role: string } | null {
  const entry = TESTER_ROLE_MAP[prodEmail.toLowerCase()]
  if (!entry) return null
  return { testEmail: entry.testEmail, password: GIS_TEST_PASSWORD, role: entry.role }
}

export async function enableGisTestMode(prodEmail: string): Promise<boolean> {
  const account = getTestAccount(prodEmail)
  if (!account) return false

  const prodToken = localStorage.getItem('auth_token') || localStorage.getItem('token')
  if (prodToken) {
    localStorage.setItem(PROD_TOKEN_KEY, prodToken)
  }

  apiService.switchBaseUrl(GIS_TEST_API_URL)

  try {
    const response = await apiService.post<any>('/auth/login', {
      email: account.testEmail,
      password: account.password,
    })

    const token = response?.data?.access_token || response?.access_token
    if (!token) throw new Error('No token received')

    localStorage.setItem(GIS_TEST_KEY, 'true')
    localStorage.setItem('auth_token', token)
    localStorage.setItem('token', token)
    localStorage.removeItem('auth_permissions')

    window.location.href = '/dashboard'
    return true
  } catch {
    apiService.switchBaseUrl(PROD_API_URL)
    if (prodToken) {
      localStorage.setItem('auth_token', prodToken)
      localStorage.setItem('token', prodToken)
    }
    return false
  }
}

export function disableGisTestMode() {
  localStorage.removeItem(GIS_TEST_KEY)
  apiService.switchBaseUrl(PROD_API_URL)

  const prodToken = localStorage.getItem(PROD_TOKEN_KEY)
  if (prodToken) {
    localStorage.setItem('auth_token', prodToken)
    localStorage.setItem('token', prodToken)
    localStorage.removeItem(PROD_TOKEN_KEY)
  } else {
    localStorage.removeItem('auth_token')
    localStorage.removeItem('token')
  }
  localStorage.removeItem('auth_permissions')
  window.location.href = '/dashboard'
}

export function initGisTestMode() {
  if (!isGisTestMode()) return

  // If there's no auth token the session is dead — clear GIS state so the
  // login page talks to the prod API instead of the test server.
  const hasToken = localStorage.getItem('auth_token') || localStorage.getItem('token')
  if (!hasToken) {
    localStorage.removeItem(GIS_TEST_KEY)
    localStorage.removeItem(PROD_TOKEN_KEY)
    return
  }

  apiService.switchBaseUrl(GIS_TEST_API_URL)
}
