import { Fragment, useState, useEffect, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { PreloadLink } from './PreloadLink'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Users,
  Settings,
  UsersIcon,
  UserPlus,
  Menu,
  X,
  LayoutDashboard,
  Database,
  ChevronDown,
  MapPin,
  Heart,
  Building2,
  FileText,
  MessageCircle,
  Phone,
  Package,
  Shield,
  Archive,
  Activity,
  BarChart3,
  GitBranch,
  Boxes,
  UserCog,
  ClipboardList,
  FolderKanban,
  Building,
  Check,
  Globe,
  Plus,
  Banknote,
  CheckCircle,
  Wallet,
  Upload,
  Calendar,
  Mail,
  BookOpen,
  GraduationCap,
  BookMarked,
  Clock,
  ShoppingBag,
  ShoppingCart,
  Ticket,
  TrendingUp,
  ClipboardCheck,
  Inbox,
  PackageSearch,
  Hand,
  Gift,
  Layers,
  Megaphone,
  HelpCircle,
} from 'lucide-react'
import { cn } from '@/utils/cn'
import { useAppStore, Branch } from '@/store'
import { useAuth } from '@/contexts/AuthContext-unified'
import { branchesService } from '@/services/branches'

interface MenuItem {
  icon: any
  label: string
  path: string
  requiredPermission: string | null
  adminOnly?: boolean
  hasDropdown?: boolean
  subItems?: SubMenuItem[]
}

interface SubMenuItem {
  icon: any
  label: string
  path: string
  requiredPermission: string
  /** Optional category heading; a heading shows wherever the section changes. */
  section?: string
}

interface MenuGroup {
  label: string
  items: MenuItem[]
}

// Grouped menu items with required permissions
const menuGroups: MenuGroup[] = [
  {
    label: 'Main',
    items: [
      {
        icon: LayoutDashboard,
        label: 'Dashboard',
        path: '/dashboard',
        requiredPermission: 'dashboard:view',
      },
      {
        icon: TrendingUp,
        label: 'Growth Intelligence',
        path: '/gis',
        requiredPermission: 'gis:view-dashboard',
      },
      {
        icon: ClipboardCheck,
        label: 'Attendance',
        path: '/attendance',
        requiredPermission: 'attendance:record',
        adminOnly: true,
      },
      {
        icon: Users,
        label: 'My Group',
        path: '/my-group',
        requiredPermission: 'workforce-rating:view',
      },
    ],
  },
  {
    label: 'People',
    items: [
      {
        icon: UsersIcon,
        label: 'Members',
        path: '/members',
        requiredPermission: 'members:view',
        hasDropdown: true,
        subItems: [
          {
            icon: FileText,
            label: 'Reports',
            path: '/members/reports',
            requiredPermission: 'members:view-stats',
          },
          {
            icon: ClipboardList,
            label: 'Service Reports',
            path: '/members/service-reports',
            requiredPermission: 'service-reports:view',
          },
          {
            icon: Upload,
            label: 'Profile Submissions',
            path: '/members/profile-submissions',
            requiredPermission: 'members:manage-profile-submissions',
          },
        ],
      },
      {
        icon: UserPlus,
        label: 'First Timers',
        path: '/first-timers',
        requiredPermission: 'first-timers:view',
        hasDropdown: true,
        subItems: [
          {
            icon: ClipboardList,
            label: 'My Assignments',
            path: '/my-assigned-first-timers',
            requiredPermission: 'first-timers:view-assigned',
          },
          {
            icon: Phone,
            label: 'Call Reports',
            path: '/first-timers/call-reports',
            requiredPermission: 'first-timers:view-call-reports',
          },
          {
            icon: MessageCircle,
            label: 'Messages',
            path: '/first-timers/message-drafts',
            requiredPermission: 'first-timers:view',
          },
          {
            icon: BarChart3,
            label: 'Analytics',
            path: '/first-timers/reports',
            requiredPermission: 'first-timers:view-stats',
          },
        ],
      },
    ],
  },
  {
    label: 'Organization',
    items: [
      {
        icon: FolderKanban,
        label: 'Groups',
        path: '/groups',
        requiredPermission: 'groups:view',
        adminOnly: true,
        hasDropdown: true,
        subItems: [
          {
            icon: MapPin,
            label: 'Districts',
            path: '/groups?page=1&limit=20&search=&type=district',
            requiredPermission: 'groups:view',
          },
          {
            icon: Heart,
            label: 'Ministries',
            path: '/groups?page=1&limit=20&search=&type=ministry',
            requiredPermission: 'groups:view',
          },
          {
            icon: Building2,
            label: 'Units',
            path: '/groups?page=1&limit=20&search=&type=unit',
            requiredPermission: 'groups:view',
          },
        ],
      },
      {
        icon: GitBranch,
        label: 'Campuses',
        path: '/branches',
        requiredPermission: 'branches:view',
      },
      {
        icon: Calendar,
        label: 'Events',
        path: '/events',
        requiredPermission: 'events:view',
      },
      {
        icon: GraduationCap,
        label: 'Workers Training',
        path: '/workers-training',
        requiredPermission: 'workers-training:view-cohorts',
        hasDropdown: true,
        subItems: [
          {
            icon: Users,
            label: 'Trainees',
            path: '/workers-training/trainees',
            requiredPermission: 'workers-training:view-trainees',
          },
        ],
      },
    ],
  },
  {
    label: 'Resources',
    items: [
      {
        icon: BookOpen,
        label: 'Library',
        path: '/library',
        requiredPermission: 'library:view-books',
        hasDropdown: true,
        subItems: [
          {
            icon: BookMarked,
            label: 'Borrowings',
            path: '/library/borrowings',
            requiredPermission: 'library:view-borrowings',
          },
          {
            icon: Clock,
            label: 'Overdue',
            path: '/library/overdue',
            requiredPermission: 'library:view-overdue',
          },
          {
            icon: Archive,
            label: 'Categories',
            path: '/library/categories',
            requiredPermission: 'library:view-categories',
          },
        ],
      },
      {
        icon: Boxes,
        label: 'Inventory',
        path: '/inventory',
        requiredPermission: 'inventory:view-items',
        hasDropdown: true,
        subItems: [
          {
            icon: Package,
            label: 'Items',
            path: '/inventory/items',
            requiredPermission: 'inventory:view-items',
          },
          {
            icon: Archive,
            label: 'Categories',
            path: '/inventory/categories',
            requiredPermission: 'inventory:view-categories',
          },
          {
            icon: Activity,
            label: 'Movements',
            path: '/inventory/movements',
            requiredPermission: 'inventory:view-movements',
          },
          {
            icon: BarChart3,
            label: 'Reports',
            path: '/inventory/reports',
            requiredPermission: 'inventory:view-stats',
          },
        ],
      },
    ],
  },
  {
    label: 'Store',
    items: [
      {
        icon: ShoppingBag,
        label: 'Store',
        path: '/store/products',
        requiredPermission: 'store:view-products',
        hasDropdown: true,
        subItems: [
          {
            icon: ShoppingCart,
            label: 'Orders',
            path: '/store/orders',
            requiredPermission: 'store:view-orders',
          },
          {
            icon: Ticket,
            label: 'Coupons',
            path: '/store/coupons',
            requiredPermission: 'store:manage-coupons',
          },
        ],
      },
    ],
  },
  {
    label: 'Operations',
    items: [
      {
        icon: ShoppingBag,
        label: 'Sunday Orders',
        path: '/sunday-orders',
        requiredPermission: 'sunday-orders:view-dashboard',
        hasDropdown: true,
        subItems: [
          { icon: Package, label: 'Products', path: '/sunday-orders/products', requiredPermission: 'sunday-orders:view-products' },
          { icon: Calendar, label: 'Weekly Orders', path: '/sunday-orders/weekly-orders', requiredPermission: 'sunday-orders:view-weekly-orders' },
          { icon: ShoppingCart, label: 'Customer Orders', path: '/sunday-orders/customer-orders', requiredPermission: 'sunday-orders:view-customer-orders' },
          { icon: Users, label: 'Customers', path: '/sunday-orders/customers', requiredPermission: 'sunday-orders:view-customers' },
          { icon: Banknote, label: 'Debts', path: '/sunday-orders/debts', requiredPermission: 'sunday-orders:view-debts' },
          { icon: Activity, label: 'Tracking', path: '/sunday-orders/tracking', requiredPermission: 'sunday-orders:view-tracking' },
        ],
      },
    ],
  },
  {
    label: 'Website',
    items: [
      {
        icon: Globe,
        label: 'Website',
        path: '/website',
        requiredPermission: 'website:view-content',
        hasDropdown: true,
        subItems: [
          { section: 'Messages', icon: BookOpen, label: 'Sermons', path: '/website/sermons', requiredPermission: 'website:view-content' },
          { section: 'Messages', icon: Layers, label: 'Series', path: '/website/series', requiredPermission: 'website:view-content' },
          { section: 'Messages', icon: Megaphone, label: 'Push Buttons', path: '/website/devotionals', requiredPermission: 'website:view-content' },
          { section: 'Messages', icon: Calendar, label: 'Events', path: '/website/events', requiredPermission: 'events:view' },
          { section: 'People & Pages', icon: Users, label: 'Pastors', path: '/website/pastors', requiredPermission: 'website:view-content' },
          { section: 'People & Pages', icon: MessageCircle, label: 'Testimonies', path: '/website/testimonies', requiredPermission: 'website:view-content' },
          { section: 'People & Pages', icon: Building2, label: 'Units', path: '/website/units', requiredPermission: 'website:view-content' },
          { section: 'People & Pages', icon: Heart, label: 'Tribe Groups', path: '/website/tribe-groups', requiredPermission: 'website:view-content' },
          { section: 'People & Pages', icon: HelpCircle, label: 'FAQs', path: '/website/faqs', requiredPermission: 'website:view-content' },
          { section: 'People & Pages', icon: MapPin, label: 'Campuses', path: '/website/campuses', requiredPermission: 'branches:view' },
          { section: 'Shop & Giving', icon: ShoppingBag, label: 'Products', path: '/website/products', requiredPermission: 'store:view-products' },
          { section: 'Shop & Giving', icon: Gift, label: 'Donations', path: '/website/donations', requiredPermission: 'giving:view-donations' },
          { section: 'Shop & Giving', icon: Wallet, label: 'Giving Accounts', path: '/website/giving-accounts', requiredPermission: 'giving:view-accounts' },
          { section: 'Care & Inbox', icon: Inbox, label: 'Form Submissions', path: '/website/submissions', requiredPermission: 'website:view-submissions' },
          { section: 'Care & Inbox', icon: PackageSearch, label: 'Lost and Found', path: '/website/lost-items', requiredPermission: 'lost-found:view' },
          { section: 'Care & Inbox', icon: Hand, label: 'Claims', path: '/website/claims', requiredPermission: 'lost-found:view-claims' },
          { section: 'Site', icon: Settings, label: 'Site Settings', path: '/website/settings', requiredPermission: 'website:view-content' },
        ],
      },
    ],
  },
  {
    label: 'Finance',
    items: [
      {
        icon: Banknote,
        label: 'Finance',
        path: '/finance',
        requiredPermission: 'finance:view-my-requisitions',
        hasDropdown: true,
        subItems: [
          {
            icon: CheckCircle,
            label: 'Approvals',
            path: '/finance/approvals',
            requiredPermission: 'finance:approve-requisition',
          },
          {
            icon: Wallet,
            label: 'Disbursements',
            path: '/finance/disbursements',
            requiredPermission: 'finance:disburse',
          },
        ],
      },
    ],
  },
  {
    label: 'Communication',
    items: [
      {
        icon: Mail,
        label: 'Messaging',
        path: '/bulk-email',
        requiredPermission: 'bulk-email:view-campaigns',
        hasDropdown: true,
        subItems: [
          {
            icon: Activity,
            label: 'Send History',
            path: '/bulk-email/history',
            requiredPermission: 'bulk-email:view-campaigns',
          },
        ],
      },
    ],
  },
  {
    label: 'Administration',
    items: [
      {
        icon: Shield,
        label: 'Audit Logs',
        path: '/audit',
        requiredPermission: 'audit-logs:view',
        hasDropdown: true,
        subItems: [
          {
            icon: FileText,
            label: 'Logs',
            path: '/audit/logs',
            requiredPermission: 'audit-logs:view',
          },
          {
            icon: BarChart3,
            label: 'Statistics',
            path: '/audit/reports',
            requiredPermission: 'audit-logs:view-statistics',
          },
        ],
      },
      {
        icon: Database,
        label: 'Bulk Upload',
        path: '/bulk-operations',
        requiredPermission: 'bulk-operations:view-history',
      },
      {
        icon: Upload,
        label: 'Entry Import',
        path: '/entry-import',
        requiredPermission: 'entry-import:access',
      },
      {
        icon: UserCog,
        label: 'Roles',
        path: '/roles',
        requiredPermission: 'roles:view-roles',
      },
      {
        icon: Users,
        label: 'Users',
        path: '/user-management',
        requiredPermission: 'users:view',
      },
    ],
  },
  {
    label: 'Account',
    items: [
      {
        icon: Settings,
        label: 'My Settings',
        path: '/my-settings',
        requiredPermission: null,
      },
    ],
  },
  {
    label: 'System',
    items: [
      {
        icon: Settings,
        label: 'Admin Settings',
        path: '/settings',
        requiredPermission: 'dashboard:view-settings',
      },
    ],
  },
]

export default function Sidebar() {
  const location = useLocation()
  const navigate = useNavigate()
  const {
    selectedBranch,
    setSelectedBranch,
    branches,
    setBranches,
  } = useAppStore()
  const [isMobile, setIsMobile] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [openDropdowns, setOpenDropdowns] = useState<string[]>([])
  const [branchDropdownOpen, setBranchDropdownOpen] = useState(false)
  const { member, hasPermission, hasSystemRole } = useAuth()

  const canViewAllBranches = hasPermission('branches:view-all')
  const canCreateBranch = hasPermission('branches:create')

  // Check for super admin - check role slug, systemRoles, or role name
  const isSuperAdmin = hasSystemRole('super_admin') ||
    (member?.role as any)?.slug === 'super-admin' ||
    (member?.role as any)?.name === 'Super Admin' ||
    member?.systemRoles?.includes('super_admin' as any)

  const isAdmin = isSuperAdmin ||
    (member?.role as any)?.slug === 'admin-officer' ||
    (member?.role as any)?.name === 'Admin Officer' ||
    (member?.role as any)?.isSystemRole === true


  // Fetch branches if user has permission
  useEffect(() => {
    if (canViewAllBranches && branches.length === 0) {
      branchesService.getBranchesForSelector()
        .then((data) => {
          setBranches(data.filter(b => b.isActive))
        })
        .catch((_err) => {
        })
    }
  }, [canViewAllBranches, branches.length, setBranches])

  // Filter menu groups based on user permissions
  const filteredGroups = useMemo(() => {
    if (!member) return []

    return menuGroups
      .map((group) => ({
        ...group,
        items: group.items
          .filter((item) => {
            if (item.requiredPermission === null) return true
            // Entry Import is super admin only
            if (item.requiredPermission === 'entry-import:access') {
              return isSuperAdmin
            }
            if (item.adminOnly) {
              return isAdmin && hasPermission(item.requiredPermission)
            }
            return hasPermission(item.requiredPermission)
          })
          .map((item) => {
            if (item.hasDropdown && item.subItems) {
              return {
                ...item,
                subItems: item.subItems.filter(
                  (subItem) =>
                    !subItem.requiredPermission ||
                    hasPermission(subItem.requiredPermission)
                ),
              }
            }
            return item
          }),
      }))
      .filter((group) => group.items.length > 0)
  }, [member, hasPermission, isSuperAdmin, isAdmin])

  const toggleDropdown = (itemPath: string) => {
    setOpenDropdowns((prev) =>
      prev.includes(itemPath)
        ? prev.filter((path) => path !== itemPath)
        : [...prev, itemPath]
    )
  }

  const isDropdownOpen = (itemPath: string) => openDropdowns.includes(itemPath)

  const isPathActive = (path: string) => {
    if (path.includes('?')) {
      const [pathname, queryString] = path.split('?')
      const urlParams = new URLSearchParams(queryString)
      const currentParams = new URLSearchParams(location.search)
      return (
        location.pathname === pathname &&
        Array.from(urlParams.entries()).every(
          ([key, value]) => currentParams.get(key) === value
        )
      )
    }
    return location.pathname === path
  }

  const isSubItemActive = (subItems?: SubMenuItem[]) => {
    return subItems?.some((subItem) => isPathActive(subItem.path))
  }

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
      if (window.innerWidth >= 768) {
        setMobileMenuOpen(false)
      }
    }

    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  // Inline Branch Dropdown Component
  const BranchDropdown = () => {
    if (!canViewAllBranches) return null

    const handleSelectBranch = (branch: Branch | null) => {
      setSelectedBranch(branch)
      setBranchDropdownOpen(false)
    }

    return (
      <div className="relative">
        <button
          onClick={() => setBranchDropdownOpen(!branchDropdownOpen)}
          className={cn(
            'flex items-center gap-1.5 px-2 py-1 rounded-md transition-all duration-200',
            'bg-[#1d3f66] hover:bg-[#1d3f66]/80',
            'border border-[#1d3f66] hover:border-[#13A89E]/30'
          )}
        >
          {selectedBranch ? (
            <Building className="w-3 h-3 text-[#13A89E]" />
          ) : (
            <Globe className="w-3 h-3 text-[#13A89E]" />
          )}
          <span className="text-[11px] font-medium text-slate-300 max-w-[100px] truncate">
            {selectedBranch?.name || 'All Campuses'}
          </span>
          <ChevronDown
            className={cn(
              'w-3 h-3 text-slate-400 transition-transform duration-200',
              branchDropdownOpen && 'rotate-180'
            )}
          />
        </button>

        {/* Dropdown */}
        <AnimatePresence>
          {branchDropdownOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
              className="absolute top-full left-0 mt-1 z-50 min-w-[160px]"
            >
              <div className="bg-[#0A1628] border border-[#1d3f66] rounded-lg shadow-xl overflow-hidden">
                {/* All Branches Option */}
                <button
                  onClick={() => handleSelectBranch(null)}
                  className={cn(
                    'w-full px-3 py-2 flex items-center gap-2 text-left transition-colors',
                    'hover:bg-[#1d3f66]/50',
                    !selectedBranch && 'bg-[#13A89E]/20'
                  )}
                >
                  <Globe className="w-3.5 h-3.5 text-[#13A89E]" />
                  <span className="text-[11px] text-white flex-1">All Campuses</span>
                  {!selectedBranch && (
                    <Check className="w-3.5 h-3.5 text-[#13A89E]" />
                  )}
                </button>

                {/* Divider */}
                {branches.length > 0 && (
                  <div className="h-px bg-[#1d3f66] mx-2" />
                )}

                {/* Branch List */}
                <div className="max-h-48 overflow-y-auto">
                  {branches.map((branch) => (
                    <button
                      key={branch._id}
                      onClick={() => handleSelectBranch(branch)}
                      className={cn(
                        'w-full px-3 py-2 flex items-center gap-2 text-left transition-colors',
                        'hover:bg-[#1d3f66]/50',
                        selectedBranch?._id === branch._id && 'bg-[#13A89E]/20'
                      )}
                    >
                      <Building className="w-3.5 h-3.5 text-[#13A89E]" />
                      <span className="text-[11px] text-white flex-1 truncate">
                        {branch.name}
                      </span>
                      {selectedBranch?._id === branch._id && (
                        <Check className="w-3.5 h-3.5 text-[#13A89E]" />
                      )}
                    </button>
                  ))}
                </div>

                {branches.length === 0 && (
                  <div className="px-3 py-2 text-[11px] text-slate-500 text-center">
                    No campuses available
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    )
  }

  // Called as a plain function, not rendered as <NavItem />: a component declared inside
  // Sidebar is a new type on every render, which made React rebuild every sidebar link
  // (and replay dropdown animations) on each navigation.
  const renderNavItem = ({
    item,
    onNavigate,
  }: {
    item: MenuItem
    onNavigate?: () => void
  }) => {
    const isActive = isPathActive(item.path)
    const hasSubItems = item.hasDropdown && item.subItems
    const isOpen = isDropdownOpen(item.path)
    const hasActiveSubItem = hasSubItems && isSubItemActive(item.subItems)

    return (
      <div>
        <div className="flex items-center">
          <PreloadLink
            to={item.path}
            onClick={onNavigate}
            className={cn(
              'flex items-center gap-3 flex-1 px-3 py-2 text-[13px] rounded-lg transition-all duration-200',
              'text-slate-400 hover:text-white hover:bg-[#1d3f66]',
              (isActive || hasActiveSubItem) &&
                'bg-[#13A89E]/15 text-white border-l-2 border-[#13A89E]'
            )}
          >
            <item.icon
              className={cn(
                'w-4 h-4 flex-shrink-0',
                (isActive || hasActiveSubItem) && 'text-[#13A89E]'
              )}
            />
            <span className="font-medium truncate">{item.label}</span>
          </PreloadLink>
          {hasSubItems && (
            <button
              onClick={() => toggleDropdown(item.path)}
              className={cn(
                'p-1.5 rounded-md transition-colors',
                'text-slate-500 hover:text-white hover:bg-[#1d3f66]'
              )}
            >
              <ChevronDown
                className={cn(
                  'w-3.5 h-3.5 transition-transform duration-200',
                  isOpen && 'rotate-180'
                )}
              />
            </button>
          )}
        </div>

        {/* Sub Items */}
        <AnimatePresence>
          {hasSubItems && isOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="ml-4 mt-1 pl-3 border-l border-[#1d3f66] space-y-0.5">
                {item.subItems?.map((subItem, i, all) => {
                  const isSubActive = isPathActive(subItem.path)
                  const heading = subItem.section && subItem.section !== all[i - 1]?.section ? subItem.section : null
                  return (
                    <div key={subItem.path}>
                    {heading && (
                      <p className={cn('px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-600', i > 0 ? 'pt-3' : 'pt-1')}>
                        {heading}
                      </p>
                    )}
                    <PreloadLink
                      to={subItem.path}
                      onClick={onNavigate}
                      className={cn(
                        'flex items-center gap-2.5 px-2.5 py-1.5 text-[12px] rounded-md transition-all duration-200',
                        'text-slate-500 hover:text-white hover:bg-[#1d3f66]/50',
                        isSubActive &&
                          'text-[#13A89E] bg-[#1d3f66]/40'
                      )}
                    >
                      <subItem.icon className="w-3.5 h-3.5 flex-shrink-0" />
                      <span className="truncate">{subItem.label}</span>
                    </PreloadLink>
                    </div>
                  )
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    )
  }

  // Mobile Sidebar
  if (isMobile) {
    return (
      <>
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="md:hidden fixed top-4 left-4 z-50 p-2.5 bg-[#0F2441] text-white rounded-xl shadow-lg border border-[#1d3f66]"
        >
          <Menu className="h-5 w-5" />
        </button>

        <AnimatePresence>
          {mobileMenuOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 md:hidden"
                onClick={() => setMobileMenuOpen(false)}
              />
              <motion.div
                initial={{ x: -300 }}
                animate={{ x: 0 }}
                exit={{ x: -300 }}
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                className="fixed left-0 top-0 h-full w-72 bg-[#0F2441] z-50 flex flex-col shadow-2xl"
              >
                {/* Mobile Header */}
                <div className="border-b border-[#1d3f66] p-4">
                  <div className="flex items-center justify-between">
                    <img src="/brand/logo-white.svg" alt="PowerPoint Tribe" className="h-7" />
                    <button
                      onClick={() => setMobileMenuOpen(false)}
                      className="p-1.5 text-slate-400 hover:text-white hover:bg-[#1d3f66] rounded-lg transition-colors"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  {/* Branch Dropdown & Add Button */}
                  <div className="flex items-center gap-2 mt-3">
                    <BranchDropdown />
                    {canCreateBranch && (
                      <button
                        onClick={() => {
                          navigate('/branches/new')
                          setMobileMenuOpen(false)
                        }}
                        className="p-1.5 rounded-md bg-[#13A89E] hover:bg-[#0F8C83] transition-colors"
                        title="Add Campus"
                      >
                        <Plus className="w-3.5 h-3.5 text-white" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Mobile Navigation */}
                <nav className="flex-1 overflow-y-auto p-3 space-y-4">
                  {filteredGroups.map((group) => (
                    <div key={group.label}>
                      <div className="px-3 py-1.5 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                        {group.label}
                      </div>
                      <div className="space-y-0.5">
                        {group.items.map((item) => (
                          <Fragment key={item.path}>
                            {renderNavItem({ item, onNavigate: () => setMobileMenuOpen(false) })}
                          </Fragment>
                        ))}
                      </div>
                    </div>
                  ))}
                </nav>

                {/* Mobile Footer */}
                <div className="p-4 border-t border-[#1d3f66]">
                  <p className="text-[10px] text-slate-600 text-center">
                    Church Management System
                  </p>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </>
    )
  }

  // Desktop Sidebar
  return (
    <div
      className={cn(
        'hidden md:flex fixed left-0 top-0 h-full w-[240px] bg-[#0F2441] z-40 flex-col',
        'border-r border-[#1d3f66]'
      )}
    >
      {/* Header */}
      <div className="border-b border-[#1d3f66] p-3">
        <div className="flex items-center">
          <img src="/brand/logo-white.svg" alt="PowerPoint Tribe" className="h-7" />
        </div>
        {/* Branch Dropdown & Add Button */}
        <div className="flex items-center gap-2 mt-3">
          <BranchDropdown />
          {canCreateBranch && (
            <button
              onClick={() => navigate('/branches/new')}
              className="p-1.5 rounded-md bg-[#13A89E] hover:bg-[#0F8C83] transition-colors"
              title="Add Campus"
            >
              <Plus className="w-3.5 h-3.5 text-white" />
            </button>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden p-2 space-y-3 scrollbar-thin scrollbar-thumb-[#1d3f66] scrollbar-track-transparent">
        {filteredGroups.map((group) => (
          <div key={group.label}>
            <div className="px-3 py-1 text-[10px] font-semibold text-slate-600 uppercase tracking-wider">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <div key={item.path} className="relative group">
                  {renderNavItem({ item })}
                </div>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-[#1d3f66]">
        <p className="text-[10px] text-slate-600 text-center">
          v1.0.0 &middot; CMS
        </p>
      </div>
    </div>
  )
}
