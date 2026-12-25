import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext-unified'
import LoadingSpinner from './ui/LoadingSpinner'
import { debugLog } from './DebugPanel'

interface ProtectedRouteProps {
  children: React.ReactNode
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, member } = useAuth()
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

  debugLog('Authentication check passed, rendering children')
  return <>{children}</>
}