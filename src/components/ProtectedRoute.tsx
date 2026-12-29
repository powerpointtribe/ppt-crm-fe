import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext-unified'
import LoadingSpinner from './ui/LoadingSpinner'
import { debugLog } from './DebugPanel'

interface ProtectedRouteProps {
  children: React.ReactNode
}

// Which permission modules open each section of the app. A user needs at least
// one permission in any listed module. Sections not listed here only need a login.
const SECTION_MODULES: Record<string, string[]> = {
  gis: ['gis'],
  members: ['members', 'service-reports'],
  'service-reports': ['service-reports', 'members'],
  'first-timers': ['first-timers'],
  groups: ['groups', 'units'],
  events: ['events'],
  'workers-training': ['workers-training'],
  library: ['library'],
  inventory: ['inventory'],
  store: ['store'],
  'green-carpet': ['green-carpet'],
  website: ['website', 'events', 'branches', 'store', 'giving', 'lost-found'],
  finance: ['finance'],
  'bulk-email': ['bulk-email'],
  audit: ['audit-logs'],
  'bulk-operations': ['bulk-operations'],
  'user-management': ['users', 'user-management', 'roles'],
}
const SUPER_ADMIN_ONLY_SECTIONS = ['entry-import']

function NoAccess() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-lg font-semibold text-gray-900">You don't have access to this page</h1>
      <p className="text-sm text-gray-500 max-w-sm">
        Your role doesn't include this section. If you think it should, ask an administrator to update your role.
      </p>
      <Link to="/dashboard" className="text-sm font-medium text-blue-600 hover:underline">
        Back to dashboard
      </Link>
    </div>
  )
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, member, hasModulePermission, hasSystemRole } = useAuth()
  const location = useLocation()

  // Check if we have authentication data
  const hasToken = localStorage.getItem('auth_token')

  debugLog(`ProtectedRoute: auth=${isAuthenticated}, loading=${isLoading}, member=${!!member}, hasToken=${!!hasToken}`)

  // If still loading, show spinner
  if (isLoading) {
    debugLog('Auth context is loading, showing spinner...')
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  // If we have a token but no member data, show a loading/retry state
  // instead of rendering children with null member (which could leak UI or crash)
  if (hasToken && !member) {
    debugLog('Token exists but no member data, showing retry screen')
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-4">
        <LoadingSpinner size="lg" />
        <p className="text-sm text-gray-500">Loading your profile...</p>
        <button
          onClick={() => window.location.reload()}
          className="text-sm text-blue-600 hover:underline"
        >
          Taking too long? Tap to retry
        </button>
      </div>
    )
  }

  // If not authenticated and no token, redirect to login
  if (!isAuthenticated && !hasToken) {
    debugLog('Not authenticated and no token, redirecting to login')
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // Check if password change is required - redirect to change-password page
  const requiresPasswordChange = localStorage.getItem('require_password_change') === 'true'
  if (requiresPasswordChange && location.pathname !== '/change-password') {
    debugLog('Password change required, redirecting to change-password')
    return <Navigate to="/change-password" replace />
  }

  // Section access: mirrors what the sidebar shows, so typing a URL directly
  // cannot open a section the user's role does not include.
  if (member) {
    const role = (member as any).role
    const isSuperAdmin =
      hasSystemRole('super_admin') || role?.slug === 'super-admin' || role?.name === 'Super Admin'
    if (!isSuperAdmin) {
      const section = location.pathname.split('/').filter(Boolean)[0] || ''
      const modules = SECTION_MODULES[section]
      if (SUPER_ADMIN_ONLY_SECTIONS.includes(section) || (modules && !hasModulePermission(modules))) {
        debugLog(`No access to section "${section}"`)
        return <NoAccess />
      }
    }
  }

  debugLog('Authentication check passed, rendering children')
  return <>{children}</>
}