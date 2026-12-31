import { apiService } from '@/services/api'
import { useAppStore } from '@/store'

// The selected campus belongs to the environment it was chosen in.
function forgetSelectedCampus() {
  useAppStore.getState().setSelectedBranch(null)
}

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

// Testers are matched by the SHA-256 of their sign-in email, so no staff
// addresses ship in the app. There is no test password: the live server gives
// a signed-in tester a one-minute ticket, and the preview server swaps it for
// a session as their sample account.
const TESTER_ACCOUNTS: Record<string, { testEmail: string; role: string }> = {
  '10d1d8f12f1873fbed70e63fe8bcfea2a9ac1f50c253d1bcf0c8e2e5c16bfe29': { testEmail: 'gis.superadmin@test.local',        role: 'Super Admin' },
  'ed312d058267bcabda123e0e4e8a62e92395691bd40b4022c1fbcddbafb028fd': { testEmail: 'gis.gia-lead@test.local',          role: 'GIA Lead' },
  'aabdb8f6ac9475713263aad59e82de956b750c2de397024c0d76d03b40215262': { testEmail: 'gis.hobz-lead@test.local',         role: 'HOBz Lead' },
  'a9a9dc4afd72990b1705beb05a3d64ef998bffd026c21717461e7fc2ca514f77': { testEmail: 'gis.admin@test.local',             role: 'Admin' },
  '7f5a72b30115268a15d8c045ab93b2e5e1adf21b68be0aa9c9c2733939772c80': { testEmail: 'gis.dir-discipleship@test.local',  role: 'Ministry Director' },
  'a1cf6a088d6dc37fb0c6e4d9c3a069cde90214e1dd516dccce6376478211f5e4': { testEmail: 'gis.dir-missions@test.local',      role: 'Ministry Director' },
  '3617b1d29300d542cfa5c4970e172df049f703df6657f73622344c2446cde7c8': { testEmail: 'gis.district-pastor@test.local',   role: 'District Pastor' },
}

async function sha256Hex(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(bytes)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

export function isGisTestMode(): boolean {
  return localStorage.getItem(GIS_TEST_KEY) === 'true'
}

/**
 * Where the last visited page is remembered. Live and the preview hold
 * different records behind the same URLs, so each keeps its own: a page opened
 * in the preview must never be restored on live (it would not exist there).
 */
export function lastRouteKey(): string {
  return isGisTestMode() ? 'gis_last_route' : 'last_route'
}

export async function getTestAccount(prodEmail?: string): Promise<{ testEmail: string; role: string } | null> {
  if (!prodEmail || !window.crypto?.subtle) return null
  try {
    return TESTER_ACCOUNTS[await sha256Hex(prodEmail.trim().toLowerCase())] || null
  } catch {
    return null
  }
}

export async function canAccessGisTest(email?: string): Promise<boolean> {
  return (await getTestAccount(email)) !== null
}

export async function enableGisTestMode(prodEmail: string): Promise<boolean> {
  const account = await getTestAccount(prodEmail)
  if (!account) return false

  const prodToken = localStorage.getItem('auth_token') || localStorage.getItem('token')
  if (!prodToken) return false

  let switched = false
  try {
    // 1. Ask the live server (still signed in as the tester) for a ticket.
    const ticketResponse = await apiService.post<any>('/auth/gis-preview/ticket', {})
    const ticket = ticketResponse?.data?.ticket || ticketResponse?.ticket
    if (!ticket) throw new Error('No ticket received')

    // 2. Swap it on the preview server for a preview session.
    apiService.switchBaseUrl(GIS_TEST_API_URL)
    switched = true
    const response = await apiService.post<any>('/auth/gis-preview/exchange', { ticket })
    const token = response?.data?.access_token || response?.access_token
    if (!token) throw new Error('No token received')

    localStorage.setItem(PROD_TOKEN_KEY, prodToken)
    localStorage.setItem(GIS_TEST_KEY, 'true')
    localStorage.setItem('auth_token', token)
    localStorage.setItem('token', token)
    localStorage.removeItem('auth_permissions')
    forgetSelectedCampus()

    window.location.href = '/dashboard'
    return true
  } catch {
    if (switched) apiService.switchBaseUrl(PROD_API_URL)
    localStorage.setItem('auth_token', prodToken)
    localStorage.setItem('token', prodToken)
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
  forgetSelectedCampus()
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
