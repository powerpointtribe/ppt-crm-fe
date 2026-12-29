import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import {
  Users,
  UserPlus,
  TrendingUp,
  TrendingDown,
  Activity,
  Target,
  UserCheck,
  UserMinus,
  GraduationCap,
  Heart,
  Percent,
  ArrowRight,
  RefreshCw,
  AlertTriangle,
  Calendar,
  Building2,
  X,
  ChevronDown,
} from 'lucide-react'
import Layout from '@/components/Layout'
import { gisService } from '@/services/gis'
import { branchesService } from '@/services/branches'
import { showToast } from '@/utils/toast'
import { useAppStore } from '@/store'
import type { GisDashboard, GisFunnel } from '@/types/gis'
import { FUNNEL_STAGES } from '@/types/gis'

const stagger = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
}
const fadeUp = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
}

interface BranchOption {
  _id: string
  name: string
}

export default function GISDashboard() {
  const [dashboard, setDashboard] = useState<GisDashboard | null>(null)
  const [loading, setLoading] = useState(true)
  const [filterBranch, setFilterBranch] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [branchOptions, setBranchOptions] = useState<BranchOption[]>([])

  const { branches: storeBranches } = useAppStore()

  useEffect(() => {
    if (storeBranches.length > 0) {
      setBranchOptions(storeBranches.map((b) => ({ _id: b._id, name: b.name })))
    } else {
      branchesService.getBranches().then((list) => {
        setBranchOptions(list.map((b: any) => ({ _id: b._id, name: b.name })))
      }).catch(() => {})
    }
  }, [storeBranches])

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const filters: { branch?: string; startDate?: string; endDate?: string } = {}
      if (filterBranch) filters.branch = filterBranch
      if (startDate) filters.startDate = new Date(startDate).toISOString()
      if (endDate) filters.endDate = new Date(endDate + 'T23:59:59').toISOString()

      setDashboard(await gisService.getDashboard(filters))
    } catch {
      showToast.error('Failed to load GIS dashboard')
    } finally {
      setLoading(false)
    }
  }, [filterBranch, startDate, endDate])

  useEffect(() => {
    loadData()
  }, [loadData])

  const activeBranchName = branchOptions.find((b) => b._id === filterBranch)?.name
  const hasFilters = !!(filterBranch || startDate || endDate)
  const hasDateRange = !!(startDate && endDate)
  const rangeDays = hasDateRange
    ? Math.round((new Date(endDate + 'T23:59:59').getTime() - new Date(startDate).getTime()) / 86400000)
    : null
  const periodLabel = rangeDays !== null ? `${rangeDays}-day` : null

  if (loading) return <LoadingSkeleton />

  if (!dashboard) {
    return (
      <Layout title="Growth Intelligence">
        <div className="flex flex-col items-center justify-center py-28 text-gray-400 dark:text-gray-500">
          <AlertTriangle className="w-10 h-10 mb-4" />
          <p className="text-base font-medium">Unable to load dashboard</p>
          <button
            onClick={loadData}
            className="mt-4 text-sm text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      </Layout>
    )
  }

  const { metrics, funnel } = dashboard

  return (
    <Layout
      title="Growth Intelligence"
      subtitle="Church health metrics and growth funnel"
      actions={undefined}
    >
      <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6">
        {/* Filter bar */}
        <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
            <select
              value={filterBranch}
              onChange={(e) => setFilterBranch(e.target.value)}
              className="pl-9 pr-8 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 appearance-none cursor-pointer min-w-[160px]"
            >
              <option value="">All Campuses</option>
              {branchOptions.map((b) => (
                <option key={b._id} value={b._id}>{b.name}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                max={endDate || new Date().toISOString().split('T')[0]}
                placeholder="Start date"
                title="Start date"
                className="pl-9 pr-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400"
              />
            </div>
            <span className="text-xs text-gray-400">to</span>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                min={startDate}
                max={new Date().toISOString().split('T')[0]}
                placeholder="End date"
                title="End date"
                className="pl-9 pr-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400"
              />
            </div>
          </div>
          {hasFilters && (
            <button
              onClick={() => { setFilterBranch(''); setStartDate(''); setEndDate('') }}
              className="text-xs px-3 py-2 rounded-lg text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition flex items-center gap-1.5 font-medium"
            >
              <X className="w-3.5 h-3.5" /> Clear filters
            </button>
          )}
          {hasFilters && (
            <span className="text-xs text-gray-400 dark:text-gray-500 ml-1">
              Showing {activeBranchName || 'all campuses'}
              {startDate && ` from ${new Date(startDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`}
              {endDate && ` to ${new Date(endDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`}
            </span>
          )}
        </motion.div>

        {/* Hero KPIs */}
        <motion.div variants={fadeUp} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <HeroKPI
            label="Active Members"
            value={metrics.totalActiveMembers ?? 0}
            format="number"
            icon={Users}
            accent="#6366F1"
          />
          <HeroKPI
            label="Avg Sunday Attendance"
            value={metrics.avgSundayAttendance ?? 0}
            format="number"
            icon={UserCheck}
            accent="#3B82F6"
          />
          <HeroKPI
            label={periodLabel ? `Growth (${periodLabel})` : 'Month-over-Month Growth'}
            value={metrics.growthRate ?? 0}
            format="percent-signed"
            icon={(metrics.growthRate ?? 0) >= 0 ? TrendingUp : TrendingDown}
            accent={(metrics.growthRate ?? 0) >= 0 ? '#10B981' : '#EF4444'}
          />
        </motion.div>

        {/* Metric categories — 2-column grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <MetricGroup
            title="Outreach"
            metrics={[
              { label: periodLabel ? `First Timers (${periodLabel})` : 'First Timers This Month', value: metrics.firstTimerCount ?? 0, icon: UserPlus },
              { label: 'Conversion Rate', value: metrics.firstTimerConversionRate ?? 0, suffix: '%', icon: Target, sub: periodLabel ? `${periodLabel} window` : '90-day window' },
              { label: 'Follow-Up Rate', value: metrics.followUpRate ?? 0, suffix: '%', icon: Percent, health: (metrics.followUpRate ?? 0) >= 80 ? 'good' : (metrics.followUpRate ?? 0) >= 50 ? 'warn' : 'bad' },
              { label: periodLabel ? `New Members (${periodLabel})` : 'New Members This Month', value: metrics.newMembersThisMonth ?? 0, icon: UserPlus },
            ]}
          />
          <MetricGroup
            title="Retention"
            metrics={[
              { label: `${periodLabel || '90-Day'} Retention Rate`, value: metrics.retentionRate ?? 0, suffix: '%', icon: Heart, health: (metrics.retentionRate ?? 0) >= 70 ? 'good' : (metrics.retentionRate ?? 0) >= 50 ? 'warn' : 'bad' },
              { label: 'Regular Attendees', value: metrics.regularAttendees ?? 0, icon: UserCheck, sub: periodLabel ? `4+ services in ${periodLabel} range` : '4+ services in 90 days' },
              { label: 'Not Attending', value: metrics.inactiveMembers ?? 0, icon: UserMinus, sub: periodLabel ? `No attendance in ${periodLabel} range` : 'No attendance in 60+ days', health: (metrics.inactiveMembers ?? 0) > 20 ? 'bad' : (metrics.inactiveMembers ?? 0) > 10 ? 'warn' : 'good' },
              { label: periodLabel ? `Attrition (${periodLabel})` : 'Monthly Attrition', value: metrics.attritionCount ?? 0, icon: UserMinus, health: (metrics.attritionCount ?? 0) > 5 ? 'bad' : (metrics.attritionCount ?? 0) > 2 ? 'warn' : 'good' },
            ]}
          />
          <MetricGroup
            title="Discipleship"
            metrics={[
              { label: 'District Participation', value: metrics.districtParticipationRate ?? 0, suffix: '%', icon: Users, sub: 'Attended a district meeting' },
              { label: 'Serving Rate', value: metrics.servingRate ?? 0, suffix: '%', icon: Activity, sub: 'Members active in units' },
              { label: 'Unit Participation', value: metrics.unitParticipationRate ?? 0, suffix: '%', icon: Users, sub: 'Attended a unit meeting' },
              { label: 'In Training', value: metrics.inTrainingCount ?? 0, icon: GraduationCap, sub: 'Leadership pipeline' },
            ]}
          />
          <motion.div variants={fadeUp}>
            <FunnelCard funnel={funnel} />
          </motion.div>
        </div>

        {/* Exit Reasons */}
        {metrics.exitReasons?.length > 0 && (
          <motion.div variants={fadeUp}>
            <ExitReasonsCard reasons={metrics.exitReasons} periodLabel={periodLabel} />
          </motion.div>
        )}

      </motion.div>
    </Layout>
  )
}

/* ── Hero KPI ── */

function HeroKPI({
  label,
  value,
  format,
  icon: Icon,
  accent,
}: {
  label: string
  value: number
  format: 'number' | 'percent-signed'
  icon: typeof Users
  accent: string
}) {
  const safeValue = value ?? 0
  const formatted =
    format === 'percent-signed'
      ? `${safeValue > 0 ? '+' : ''}${safeValue}%`
      : safeValue.toLocaleString()

  return (
    <div className="relative overflow-hidden rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 px-6 py-5">
      <div
        className="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl"
        style={{ backgroundColor: accent }}
      />
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-1.5">
            {label}
          </p>
          <p className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white tabular-nums leading-none">
            {formatted}
          </p>
        </div>
        <div
          className="shrink-0 w-12 h-12 rounded-xl flex items-center justify-center"
          style={{ backgroundColor: `${accent}14` }}
        >
          <Icon className="w-6 h-6" style={{ color: accent }} />
        </div>
      </div>
    </div>
  )
}

/* ── Metric Group ── */

interface CompactMetric {
  label: string
  value: number
  suffix?: string
  sub?: string
  icon: typeof Users
  health?: 'good' | 'warn' | 'bad'
}

function MetricGroup({ title, metrics }: { title: string; metrics: CompactMetric[] }) {
  return (
    <motion.div
      variants={fadeUp}
      className="rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-5"
    >
      <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-4">
        {title}
      </p>
      <div className="grid grid-cols-2 gap-x-6 gap-y-5">
        {metrics.map((m) => {
          const healthColor =
            m.health === 'good' ? 'bg-emerald-400' :
            m.health === 'warn' ? 'bg-amber-400' :
            m.health === 'bad' ? 'bg-red-400' : null

          return (
            <div key={m.label} className="min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <m.icon className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500 shrink-0" />
                <span className="text-xs text-gray-500 dark:text-gray-400 truncate">{m.label}</span>
                {healthColor && <span className={`w-2 h-2 rounded-full ${healthColor} shrink-0`} />}
              </div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white tabular-nums pl-[22px]">
                {(m.value ?? 0).toLocaleString()}{m.suffix || ''}
              </p>
              {m.sub && (
                <p className="text-[10px] text-gray-400 dark:text-gray-500 pl-[22px] mt-0.5">{m.sub}</p>
              )}
            </div>
          )
        })}
      </div>
    </motion.div>
  )
}

/* ── Funnel Card ── */

function FunnelCard({ funnel }: { funnel: GisFunnel }) {
  const stages = FUNNEL_STAGES.map((s) => ({
    ...s,
    count: funnel[s.key as keyof GisFunnel] ?? 0,
  }))
  const max = Math.max(...stages.map((s) => s.count), 1)

  return (
    <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-5 h-full flex flex-col">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-4">
        Growth Funnel
      </p>
      <div className="flex-1 flex flex-col justify-between gap-1.5">
        {stages.map((stage, idx) => {
          const pct = Math.max((stage.count / max) * 100, 10)
          const prev = idx > 0 ? stages[idx - 1].count : null
          const conv = prev && prev > 0 ? Math.round((stage.count / prev) * 100) : null

          return (
            <div key={stage.key} className="flex items-center gap-3">
              <span className="w-14 text-xs font-medium text-gray-500 dark:text-gray-400 text-right shrink-0">
                {stage.label}
              </span>
              <div className="flex-1 relative h-7">
                <div
                  className="absolute left-0 top-0 h-full rounded-md flex items-center px-3 transition-all duration-500"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: stage.color,
                    minWidth: 44,
                  }}
                >
                  <span className="text-xs font-bold text-white leading-none">
                    {stage.count.toLocaleString()}
                  </span>
                </div>
              </div>
              <span className="w-12 text-[11px] text-gray-400 text-right tabular-nums shrink-0">
                {conv !== null && (
                  <span className="flex items-center justify-end gap-0.5">
                    <ArrowRight className="w-2.5 h-2.5" />{conv}%
                  </span>
                )}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ── Exit Reasons Card ── */

function ExitReasonsCard({ reasons, periodLabel }: { reasons: { reason: string; count: number }[]; periodLabel: string | null }) {
  const total = reasons.reduce((sum, r) => sum + r.count, 0)

  return (
    <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-5">
      <div className="flex items-center justify-between mb-4">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500">
          Why Members Left
        </p>
        <span className="text-xs text-gray-400 dark:text-gray-500">
          {periodLabel ? `${periodLabel} range` : 'This month'} &middot; {total} total
        </span>
      </div>
      <div className="space-y-2.5">
        {reasons.map((r) => {
          const pct = total > 0 ? Math.round((r.count / total) * 100) : 0
          return (
            <div key={r.reason} className="flex items-center gap-3">
              <span className="text-xs text-gray-600 dark:text-gray-300 min-w-0 truncate flex-1">
                {r.reason}
              </span>
              <div className="w-32 h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden shrink-0">
                <div
                  className="h-full bg-red-400 dark:bg-red-500 rounded-full transition-all"
                  style={{ width: `${Math.max(pct, 4)}%` }}
                />
              </div>
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400 tabular-nums w-12 text-right shrink-0">
                {r.count} ({pct}%)
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ── Loading Skeleton ── */

function LoadingSkeleton() {
  return (
    <Layout title="Growth Intelligence">
      <div className="animate-pulse space-y-6">
        <div className="flex gap-2.5">
          <div className="h-9 w-40 bg-gray-100 dark:bg-gray-800 rounded-lg" />
          <div className="h-9 w-40 bg-gray-100 dark:bg-gray-800 rounded-lg" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 bg-gray-100 dark:bg-gray-800 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-52 bg-gray-100 dark:bg-gray-800 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="h-72 bg-gray-100 dark:bg-gray-800 rounded-xl" />
          <div className="h-72 bg-gray-100 dark:bg-gray-800 rounded-xl" />
        </div>
      </div>
    </Layout>
  )
}
