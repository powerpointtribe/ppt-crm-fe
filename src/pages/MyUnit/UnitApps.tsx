import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  BookOpen, Package, ShoppingBag, Mail,
  GraduationCap, Globe, ChevronRight, LayoutGrid,
  ClipboardList,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext-unified'
import type { LucideIcon } from 'lucide-react'

interface AppCard {
  key: string
  label: string
  description: string
  icon: LucideIcon
  path: string
  permission: string
  accent: string
  bg: string
}

const APP_REGISTRY: AppCard[] = [
  {
    key: 'library',
    label: 'Library',
    description: 'Manage books, borrowings and returns',
    icon: BookOpen,
    path: '/library',
    permission: 'library:view-books',
    accent: 'text-indigo-600 dark:text-indigo-400',
    bg: 'bg-indigo-50 dark:bg-indigo-900/20',
  },
  {
    key: 'inventory',
    label: 'Inventory',
    description: 'Track items, stock and movements',
    icon: Package,
    path: '/inventory',
    permission: 'inventory:view-items',
    accent: 'text-orange-600 dark:text-orange-400',
    bg: 'bg-orange-50 dark:bg-orange-900/20',
  },
  {
    key: 'store',
    label: 'Store',
    description: 'Products, orders and coupons',
    icon: ShoppingBag,
    path: '/store/products',
    permission: 'store:view-products',
    accent: 'text-pink-600 dark:text-pink-400',
    bg: 'bg-pink-50 dark:bg-pink-900/20',
  },
  {
    key: 'bulk-email',
    label: 'Messaging',
    description: 'Email campaigns and templates',
    icon: Mail,
    path: '/bulk-email',
    permission: 'bulk-email:view-campaigns',
    accent: 'text-sky-600 dark:text-sky-400',
    bg: 'bg-sky-50 dark:bg-sky-900/20',
  },
  {
    key: 'workers-training',
    label: 'Workers Training',
    description: 'Cohorts and trainee management',
    icon: GraduationCap,
    path: '/workers-training',
    permission: 'workers-training:view-cohorts',
    accent: 'text-violet-600 dark:text-violet-400',
    bg: 'bg-violet-50 dark:bg-violet-900/20',
  },
  {
    key: 'website',
    label: 'Website',
    description: 'Manage public site content',
    icon: Globe,
    path: '/website',
    permission: 'website:view-content',
    accent: 'text-teal-600 dark:text-teal-400',
    bg: 'bg-teal-50 dark:bg-teal-900/20',
  },
  {
    key: 'sunday-orders',
    label: 'Sunday Orders',
    description: 'Manage weekly orders, products and sales',
    icon: ClipboardList,
    path: '/sunday-orders',
    permission: 'sunday-orders:view-dashboard',
    accent: 'text-amber-600 dark:text-amber-400',
    bg: 'bg-amber-50 dark:bg-amber-900/20',
  },
]

export default function UnitApps() {
  const navigate = useNavigate()
  const { hasPermission } = useAuth()

  const availableApps = APP_REGISTRY.filter((app) => hasPermission(app.permission))

  if (availableApps.length === 0) {
    return (
      <div className="text-center py-16 text-gray-500 dark:text-gray-400">
        <LayoutGrid className="w-10 h-10 mx-auto mb-2 opacity-40" />
        <p className="text-sm font-medium">No apps available</p>
        <p className="text-xs mt-1">Apps will appear here based on your permissions.</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {availableApps.map((app, i) => (
        <motion.button
          key={app.key}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
          onClick={() => navigate(app.path)}
          className="flex items-start gap-4 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 hover:border-[#13A89E]/30 hover:shadow-sm transition-all text-left group"
        >
          <div className={`w-11 h-11 rounded-xl ${app.bg} flex items-center justify-center flex-shrink-0`}>
            <app.icon className={`w-5 h-5 ${app.accent}`} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-gray-900 dark:text-white group-hover:text-[#13A89E] transition-colors">
              {app.label}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              {app.description}
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-gray-300 dark:text-gray-600 group-hover:text-[#13A89E] transition flex-shrink-0 mt-1" />
        </motion.button>
      ))}
    </div>
  )
}
