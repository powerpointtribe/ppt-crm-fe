import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { membersService } from '../services/members-unified';
import { isGisTestMode, disableGisTestMode, lastRouteKey } from '../utils/gisTestMode';
import type { Member } from '../types';

interface AuthContextType {
  member: Member | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => void;
  refreshAuth: () => Promise<void>;
  // Primary permission methods (strict permissions-based access)
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions: string[]) => boolean;
  hasAllPermissions: (permissions: string[]) => boolean;
  // Legacy methods (kept for backward compatibility, but deprecated)
  canAccessModule: (module: string) => boolean;
  /** True when the user holds at least one permission in any of the given modules */
  hasModulePermission: (modules: string[]) => boolean;
  hasSystemRole: (role: string) => boolean;
  hasLeadershipRole: (role: 'district_pastor' | 'unit_head' | 'champ') => boolean;
  // Password change requirement
  requirePasswordChange: boolean;
  clearPasswordChangeRequirement: () => void;
  // Computed flags (derived from permissions)
  isGIA: boolean;
  isPastor: boolean;
  isAdmin: boolean;
  isLeader: boolean;
  canManageMembers: boolean;
  canAccessFirstTimers: boolean;
  canManageGroups: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export { useAuth };

interface AuthProviderProps {
  children: ReactNode;
}

const CACHED_MEMBER_FIELDS = [
  '_id', 'id', 'firstName', 'lastName', 'email', 'role',
  'permissions', 'permissionsGrouped', 'accessibleModules',
  'systemRoles', 'unitType', 'branch', 'profileImage',
] as const;

function stripForCache(member: Record<string, any>): Record<string, any> {
  const stripped: Record<string, any> = {};
  for (const key of CACHED_MEMBER_FIELDS) {
    if (member[key] !== undefined) stripped[key] = member[key];
  }
  return stripped;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const initCachedPermissions = () => {
    const cachedPerms = localStorage.getItem('cached_permissions');
    if (cachedPerms) {
      try {
        return JSON.parse(cachedPerms);
      } catch {
        // corrupted cache, ignore
      }
    }
    return null;
  };

  // Initialize cached member synchronously
  const initCachedMember = (): Member | null => {
    const cachedMember = localStorage.getItem('cached_member');
    if (cachedMember) {
      try {
        return JSON.parse(cachedMember);
      } catch {
        // corrupted cache, ignore
      }
    }
    return null;
  };

  const [member, setMember] = useState<Member | null>(() => {
    return initCachedMember();
  });
  const [isLoading, setIsLoading] = useState(true);
  const [requirePasswordChange, setRequirePasswordChange] = useState<boolean>(
    () => localStorage.getItem('require_password_change') === 'true'
  );
  const [cachedPermissions, setCachedPermissions] = useState<{
    accessibleModules: string[];
    systemRoles: string[];
    permissions: string[]; // NEW: Cached permissions
    permissionsGrouped: Record<string, string[]>; // NEW: Cached grouped permissions
    role?: string;
  } | null>(initCachedPermissions);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  // Add a retry mechanism for when user comes back online
  useEffect(() => {
    const handleOnline = () => {
      const token = localStorage.getItem('auth_token');
      if (token && !member) {
        checkAuthStatus();
      }
    };

    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [member]);

  const checkAuthStatus = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      if (!token) {
        setIsLoading(false);
        return;
      }

      // Try to get user profile to validate token
      const memberProfile = await membersService.getProfile();

      // If profile is null/undefined, keep cached data and exit
      if (!memberProfile) {
        setIsLoading(false);
        return;
      }

      // Use permissions from profile response directly (backend now returns full permissions)
      const profilePermissions = memberProfile.permissions || [];
      const profileRole = memberProfile.role;

      // Build permissionsGrouped from flat permissions array
      const permissionsGrouped: Record<string, string[]> = {};
      for (const perm of profilePermissions) {
        const [module] = perm.split(':');
        if (!permissionsGrouped[module]) {
          permissionsGrouped[module] = [];
        }
        permissionsGrouped[module].push(perm);
      }

      // Set member with permissions from profile response
      const memberWithPermissions = {
        ...memberProfile,
        role: profileRole,
        permissions: profilePermissions,
        permissionsGrouped,
      };

      setMember(memberWithPermissions);
      localStorage.setItem('cached_member', JSON.stringify(stripForCache(memberWithPermissions)));

      // Cache permissions for offline use — only update cache if we got actual permissions
      const permissions = {
        accessibleModules: memberProfile.accessibleModules || [],
        systemRoles: memberProfile.systemRoles || [],
        permissions: profilePermissions,
        permissionsGrouped,
        role: profileRole?.name || profileRole
      };
      if (profilePermissions.length > 0) {
        setCachedPermissions(permissions);
        localStorage.setItem('cached_permissions', JSON.stringify(permissions));
      }

    } catch (error: any) {

      // Only remove token for explicit 401 authentication errors
      // Be very specific to avoid false positives
      const isAuthError = error.code === 401 ||
                         error.code === '401' ||
                         error.status === 401 ||
                         error.response?.status === 401;

      const isNetworkError = error.message === 'Network Error' ||
                             error.code === 'ERR_NETWORK' ||
                             !navigator.onLine;

      if (isAuthError && !isNetworkError) {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('cached_permissions');
        localStorage.removeItem('cached_member');
        setMember(null);
        setCachedPermissions(null);
      } else {
        // Network and other non-auth errors: keep cached session
      }
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const response = await membersService.login({ email, password });
      localStorage.setItem('auth_token', response.access_token);

      // Handle both 'member' and 'user' properties from API response
      const memberData = response.member || (response as any).user;

      // Use permissions from login response directly (backend now returns full permissions)
      const loginPermissions = memberData.permissions || [];
      const loginRole = memberData.role;

      // Build permissionsGrouped from flat permissions array
      const permissionsGrouped: Record<string, string[]> = {};
      for (const perm of loginPermissions) {
        const [module] = perm.split(':');
        if (!permissionsGrouped[module]) {
          permissionsGrouped[module] = [];
        }
        permissionsGrouped[module].push(perm);
      }

      // Set member with permissions from login response
      const memberWithPermissions = {
        ...memberData,
        role: loginRole,
        permissions: loginPermissions,
        permissionsGrouped,
      };

      setMember(memberWithPermissions);
      localStorage.setItem('cached_member', JSON.stringify(stripForCache(memberWithPermissions)));

      // Cache permissions for offline use
      const permissions = {
        accessibleModules: memberData.accessibleModules || [],
        systemRoles: memberData.systemRoles || [],
        permissions: loginPermissions,
        permissionsGrouped,
        role: loginRole?.name || loginRole
      };
      setCachedPermissions(permissions);
      localStorage.setItem('cached_permissions', JSON.stringify(permissions));

      // Handle password change requirement
      if (response.requirePasswordChange) {
        localStorage.setItem('require_password_change', 'true');
        setRequirePasswordChange(true);
      } else {
        localStorage.removeItem('require_password_change');
        setRequirePasswordChange(false);
      }

    } catch (error) {
      throw error;
    }
  };

  const register = async (_data: any) => {
    throw new Error('Registration is disabled. Access is restricted to authorized PowerPoint Tribe leadership only.');
  };

  const clearPasswordChangeRequirement = () => {
    localStorage.removeItem('require_password_change');
    setRequirePasswordChange(false);
  };

  const logout = () => {
    const route = localStorage.getItem(lastRouteKey());
    const token = localStorage.getItem('auth_token');
    if (route && token) {
      membersService.saveLastRoute(route).catch(() => {});
    }
    // If in GIS test mode, reset the API base URL back to prod
    // so the next login goes to the real server.
    if (isGisTestMode()) {
      disableGisTestMode();
      return;
    }
    localStorage.removeItem('auth_token');
    localStorage.removeItem('cached_permissions');
    localStorage.removeItem('cached_member');
    localStorage.removeItem('require_password_change');
    setMember(null);
    setCachedPermissions(null);
    setRequirePasswordChange(false);
  };

  const refreshAuth = async () => {
    await checkAuthStatus();
  };

  // Access control helper methods

  /**
   * Check if user has a specific permission (e.g., 'members:create')
   */
  const hasPermission = (permission: string): boolean => {
    // Use current member permissions if available and non-empty
    if (member?.permissions?.length > 0) {
      return member.permissions.includes(permission);
    }
    // Fallback to cached permissions during loading or when profile has no permissions
    if (cachedPermissions?.permissions?.length > 0) {
      return cachedPermissions.permissions.includes(permission);
    }
    return false;
  };

  /**
   * Check if user has ANY of the specified permissions
   */
  const hasAnyPermission = (permissions: string[]): boolean => {
    return permissions.some(perm => hasPermission(perm));
  };

  /**
   * Check if user has ALL of the specified permissions
   */
  const hasAllPermissions = (permissions: string[]): boolean => {
    return permissions.every(perm => hasPermission(perm));
  };

  /**
   * Check if user can access a module based on their permissions
   * Derives module access from permissions (e.g., if user has 'members:view', they can access 'members' module)
   */
  const canAccessModule = (module: string): boolean => {
    // Check if user has any permission for the module
    if (member?.permissionsGrouped?.[module]?.length > 0) {
      return true;
    }
    if (cachedPermissions?.permissionsGrouped?.[module]?.length > 0) {
      return true;
    }
    if (member?.accessibleModules?.includes) {
      return member.accessibleModules.includes(module);
    }
    if (cachedPermissions?.accessibleModules?.includes) {
      return cachedPermissions.accessibleModules.includes(module);
    }
    return false;
  };

  const hasModulePermission = (modules: string[]): boolean => {
    const memberPermissions: string[] = member?.permissions ?? [];
    const own: string[] = memberPermissions.length > 0
      ? memberPermissions
      : cachedPermissions?.permissions ?? [];
    return modules.some(
      (module) => own.some((perm) => perm.startsWith(`${module}:`)) || canAccessModule(module),
    );
  };

  const hasSystemRole = (role: string): boolean => {
    // Handle both array format and single role format
    if (member?.systemRoles?.includes) {
      return member.systemRoles.includes(role);
    }
    // Fallback to cached permissions during loading
    if (cachedPermissions?.systemRoles?.includes) {
      return cachedPermissions.systemRoles.includes(role);
    }
    // Check single role field from API or cached data
    return (member as any)?.role === role || cachedPermissions?.role === role || false;
  };

  const hasLeadershipRole = (role: 'district_pastor' | 'unit_head' | 'champ'): boolean => {
    // Leadership roles are now handled by the role-based permission system
    // Check if user has appropriate permissions instead
    switch (role) {
      case 'district_pastor':
        return hasPermission('members:view-district') || hasPermission('members:manage-district');
      case 'unit_head':
        return hasPermission('units:manage') || hasPermission('units:update');
      case 'champ':
        return hasPermission('members:view-district');
      default:
        return false;
    }
  };

  // Computed properties derived from PERMISSIONS (strict permissions-based)
  const isGIA = member?.unitType === 'gia' || false;

  // Admin check: has roles:view-roles permission (indicates admin-level access)
  const isAdmin = hasPermission('roles:view-roles') || hasPermission('roles:create-role');

  // Pastor check: can manage members and first-timers
  const isPastor = hasPermission('members:create') && hasPermission('first-timers:view');

  // Leader check: can manage any group/unit
  const isLeader = hasPermission('units:update') || hasPermission('units:create');

  // More comprehensive authentication check
  const hasToken = !!localStorage.getItem('auth_token');
  const isAuthenticated = !!member || (hasToken && !!cachedPermissions);

  // Module-specific access checks (derived from permissions)
  const canManageMembers = hasPermission('members:view');
  const canAccessFirstTimers = hasPermission('first-timers:view');
  const canManageGroups = hasPermission('units:view');

  const value: AuthContextType = {
    member,
    isLoading,
    isAuthenticated,
    login,
    register,
    logout,
    refreshAuth,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    canAccessModule,
    hasModulePermission,
    hasSystemRole,
    hasLeadershipRole,
    requirePasswordChange,
    clearPasswordChangeRequirement,
    isGIA,
    isPastor,
    isAdmin,
    isLeader,
    canManageMembers,
    canAccessFirstTimers,
    canManageGroups,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
