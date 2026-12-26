import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  TrendingUp, DollarSign, AlertCircle, ShoppingCart,
  Clock, Package, Calendar, Users, Activity, ArrowRight,
} from 'lucide-react'
import Layout from '@/components/Layout'
import { getSoDashboardStats } from '@/services/sunday-orders'
import { showToast } from '@/utils/toast'
import type { SoDashboardStats } from '@/types/sunday-orders'

const naira = (v: number) => `\u20A6${v.toLocaleString()}`

export default function SundayOrdersDashboard() {
  const navigate = useNavigate()
  const [stats, setStats] = useState<SoDashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadStats()
  }, [])

  const loadStats = async () => {
    try {
      const data = await getSoDashboardStats()
      setStats(data)
    } catch {
      showToast.error('Failed to load dashboard stats')
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    {
      label: 'YTD Revenue',
      value: stats ? naira(stats.ytdRevenue) : '--',
      icon: TrendingUp,
      color: 'text-green-600 dark:text-green-400',
      bg: 'bg-green-50 dark:bg-green-900/20',
    },
    {
      label: 'Current Week Profit',
      value: stats ? naira(stats.currentWeekProfit) : '--',
      icon: DollarSign,
      color: 'text-blue-600 dark:text-blue-400',
      bg: 'bg-blue-50 dark:bg-blue-900/20',
    },
    {
      label: 'Outstanding Debt',
      value: stats ? naira(stats.outstandingDebt) : '--',
      icon: AlertCircle,
      color: 'text-red-600 dark:text-red-400',
      bg: 'bg-red-50 dark:bg-red-900/20',
    },
    {
      label: 'Total Customer Orders',
      value: stats?.totalCustomerOrders?.toLocaleString() ?? '--',
      icon: ShoppingCart,
      color: 'text-purple-600 dark:text-purple-400',
      bg: 'bg-purple-50 dark:bg-purple-900/20',
    },
    {
      label: 'Pending Orders',
      value: stats?.pendingCustomerOrders?.toLocaleString() ?? '--',
      icon: Clock,
      color: 'text-orange-600 dark:text-orange-400',
      bg: 'bg-orange-50 dark:bg-orange-900/20',
    },
  ]

  const quickLinks = [
    { label: 'Products', path: '/sunday-orders/products', icon: Package },
    { label: 'Weekly Orders', path: '/sunday-orders/weekly-orders', icon: Calendar },
    { label: 'Customer Orders', path: '/sunday-orders/customer-orders', icon: ShoppingCart },
    { label: 'Customers', path: '/sunday-orders/customers', icon: Users },
    { label: 'Debts', path: '/sunday-orders/debts', icon: AlertCircle },
    { label: 'Tracking', path: '/sunday-orders/tracking', icon: Activity },
  ]

  if (loading) {
    return (
      <Layout title="Sunday Orders">
        <div className="animate-pulse space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-28 bg-gray-200 dark:bg-gray-700 rounded-xl" />
            ))}
          </div>
          <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded-xl" />
        </div>
      </Layout>
    )
  }

  return (
    <Layout title="Sunday Orders">
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {statCards.map((card) => (
            <div
              key={card.label}
              className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-4"
            >
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg ${card.bg} flex items-center justify-center`}>
                  <card.icon className={`w-5 h-5 ${card.color}`} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{card.label}</p>
                  <p className="text-lg font-bold text-gray-900 dark:text-white truncate">{card.value}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Selling Items */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-5">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">Top Selling Items</h3>
            {stats?.topSellingItems && stats.topSellingItems.length > 0 ? (
              <div className="space-y-3">
                {stats.topSellingItems.map((item, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xs font-bold text-gray-400 w-5">{i + 1}</span>
                      <span className="text-sm text-gray-700 dark:text-gray-300 truncate">{item.productName}</span>
                    </div>
                    <div className="flex items-center gap-4 flex-shrink-0">
                      <span className="text-xs text-gray-500 dark:text-gray-400">{item.totalQuantity} sold</span>
                      <span className="text-sm font-medium text-gray-900 dark:text-white">{naira(item.totalRevenue)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-8">No sales data yet</p>
            )}
          </div>

          {/* Quick Links */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-5">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">Quick Links</h3>
            <div className="grid grid-cols-2 gap-3">
              {quickLinks.map((link) => (
                <button
                  key={link.path}
                  onClick={() => navigate(link.path)}
                  className="flex items-center gap-3 p-3 rounded-lg border border-gray-100 dark:border-gray-700 hover:border-[#13A89E]/30 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all group text-left"
                >
                  <link.icon className="w-4 h-4 text-gray-400 group-hover:text-[#13A89E] transition-colors" />
                  <span className="text-sm text-gray-700 dark:text-gray-300 group-hover:text-[#13A89E] transition-colors">{link.label}</span>
                  <ArrowRight className="w-3 h-3 text-gray-300 dark:text-gray-600 ml-auto group-hover:text-[#13A89E] transition-colors" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
