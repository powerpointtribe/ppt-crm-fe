import {
  BookOpen, Package, ShoppingBag, Mail,
  GraduationCap, Globe, ClipboardList, Upload,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

/**
 * The apps on the Apps page. Nothing here is in the side nav. `description` is
 * also what someone without access reads, so it says what the app lets you do.
 */
export interface AppCard {
  key: string
  label: string
  description: string
  icon: LucideIcon
  path: string
  permission: string
  accent: string
  bg: string
  /** Pages inside the app worth a shortcut of their own. */
  links?: { label: string; path: string; permission: string }[]
}

export const APP_REGISTRY: AppCard[] = [
  {
    key: 'library',
    label: 'Book Library',
    description: 'Lend books and track borrowings and returns',
    icon: BookOpen,
    path: '/library',
    permission: 'library:view-books',
    accent: 'text-indigo-600 dark:text-indigo-400',
    bg: 'bg-indigo-50 dark:bg-indigo-900/20',
  },
  {
    key: 'inventory',
    label: 'Equipment & Stock',
    description: 'Track church items, stock levels and movements',
    icon: Package,
    path: '/inventory',
    permission: 'inventory:view-items',
    accent: 'text-orange-600 dark:text-orange-400',
    bg: 'bg-orange-50 dark:bg-orange-900/20',
  },
  {
    key: 'store',
    label: 'Online Store',
    description: 'Sell products and handle orders and coupons',
    icon: ShoppingBag,
    path: '/store/products',
    permission: 'store:view-products',
    links: [
      { label: 'Orders', path: '/store/orders', permission: 'store:view-orders' },
      { label: 'Coupons', path: '/store/coupons', permission: 'store:manage-coupons' },
    ],
    accent: 'text-pink-600 dark:text-pink-400',
    bg: 'bg-pink-50 dark:bg-pink-900/20',
  },
  {
    key: 'bulk-email',
    label: 'Email Campaigns',
    description: 'Send email campaigns and build templates',
    icon: Mail,
    path: '/bulk-email',
    permission: 'bulk-email:view-campaigns',
    links: [{ label: 'Send history', path: '/bulk-email/history', permission: 'bulk-email:view-campaigns' }],
    accent: 'text-sky-600 dark:text-sky-400',
    bg: 'bg-sky-50 dark:bg-sky-900/20',
  },
  {
    key: 'bulk-upload',
    label: 'Import Records',
    description: 'Upload members, groups and first timers from a file',
    icon: Upload,
    path: '/bulk-operations',
    permission: 'bulk-operations:view-history',
    accent: 'text-emerald-600 dark:text-emerald-400',
    bg: 'bg-emerald-50 dark:bg-emerald-900/20',
  },
  {
    key: 'workers-training',
    label: 'Workers Training',
    description: 'Run training cohorts, mark classes and place people in units',
    icon: GraduationCap,
    path: '/workers-training',
    permission: 'workers-training:view-cohorts',
    links: [{ label: 'People', path: '/workers-training?tab=people', permission: 'workers-training:view-trainees' }],
    accent: 'text-violet-600 dark:text-violet-400',
    bg: 'bg-violet-50 dark:bg-violet-900/20',
  },
  {
    key: 'website',
    label: 'Website Content',
    description: 'Edit what shows on the public website',
    icon: Globe,
    path: '/website',
    permission: 'website:view-content',
    accent: 'text-teal-600 dark:text-teal-400',
    bg: 'bg-teal-50 dark:bg-teal-900/20',
  },
  {
    key: 'green-carpet',
    label: 'Green Carpet Sales',
    description: 'Run Green Carpet products, orders and sales',
    icon: ClipboardList,
    path: '/green-carpet',
    permission: 'green-carpet:view-dashboard',
    accent: 'text-amber-600 dark:text-amber-400',
    bg: 'bg-amber-50 dark:bg-amber-900/20',
  },
]
