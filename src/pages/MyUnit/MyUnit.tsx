import { useState, useEffect, lazy, Suspense } from 'react'
import {
  Users, Star, Loader2, ChevronRight, BarChart3,
  Search, UserCheck, UserX, ChevronLeft, Building2, LayoutGrid,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Layout from '@/components/Layout'
import PageLoader from '@/components/PageLoader'
import { workforceRatingService, GroupMemberWithRating } from '@/services/workforce-rating'
import { motion } from 'framer-motion'

const UnitWorkforceRating = lazy(() => import('./UnitWorkforceRating'))
const UnitApps = lazy(() => import('./UnitApps'))

type Tab = 'overview' | 'ratings' | 'apps'

interface LinkedUnit {
  _id: string
  name: string
  type: string
  members?: string[]
  currentMemberCount?: number
  unitHead?: { _id: string; firstName: string; lastName: string }
}

interface LeaderGroup {
  _id: string
  name: string
  type: string
  branch?: { _id: string; name: string }
  linkedUnits?: LinkedUnit[]
  members?: string[]
  currentMemberCount?: number
}

type MemberFilter = 'all' | 'active' | 'inactive' | 'unrated'

function UnitOverview({
  groupId: _groupId,
  members,
  loading,
  onNavigate,
  isDirectorView,
}: {
  groupId: string
  members: GroupMemberWithRating[]
  loading: boolean
  onNavigate: (tab: Tab) => void
  isDirectorView?: boolean
}) {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<MemberFilter>('all')

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-[#13A89E]" />
      </div>
    )
  }

  const total = members.length
  const active = members.filter((m) => m.isActive).length
  const inactive = total - active
  const rated = members.filter((m) => m.rating).length
  const unrated = total - rated
  const avgRating =
    rated > 0
      ? (
          members
            .filter((m) => m.rating)
            .reduce((s, m) => s + (m.rating!.overallRating || 0), 0) / rated
        ).toFixed(1)
      : null

  const statCards = [
    { label: 'Members', value: total, color: 'text-gray-900 dark:text-white', bg: 'bg-gray-50 dark:bg-gray-800/50' },
    { label: 'Active', value: active, color: 'text-emerald-700 dark:text-emerald-300', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
    { label: 'Inactive', value: inactive, color: 'text-red-700 dark:text-red-300', bg: 'bg-red-50 dark:bg-red-900/20' },
    { label: 'Avg Rating', value: avgRating ?? '—', color: 'text-amber-700 dark:text-amber-300', bg: 'bg-amber-50 dark:bg-amber-900/20' },
  ]

  const quickActions = isDirectorView
    ? [
        { label: 'View Ratings', desc: `${rated}/${total} rated this month`, icon: Star, tab: 'ratings' as Tab, accent: 'text-amber-600 dark:text-amber-400' },
      ]
    : [
        { label: 'Rate Members', desc: `${rated}/${total} rated this month`, icon: Star, tab: 'ratings' as Tab, accent: 'text-amber-600 dark:text-amber-400' },
      ]

  const filtered = members.filter((m) => {
    const q = search.toLowerCase()
    const matchesSearch =
      m.firstName.toLowerCase().includes(q) ||
      m.lastName.toLowerCase().includes(q) ||
      (m.email && m.email.toLowerCase().includes(q))
    if (!matchesSearch) return false
    switch (filter) {
      case 'active': return m.isActive
      case 'inactive': return !m.isActive
      case 'unrated': return !m.rating
      default: return true
    }
  })

  const filters: { key: MemberFilter; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: total },
    { key: 'active', label: 'Active', count: active },
    { key: 'inactive', label: 'Inactive', count: inactive },
    { key: 'unrated', label: 'Unrated', count: unrated },
  ]

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {statCards.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            className={`${s.bg} rounded-xl p-4 border border-gray-100 dark:border-gray-700/50`}
          >
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              {s.label}
            </p>
            <p className={`text-2xl font-bold mt-1 ${s.color}`}>{s.value}</p>
          </motion.div>
        ))}
      </div>

      {quickActions.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {quickActions.map((action) => (
            <button
              key={action.tab}
              onClick={() => onNavigate(action.tab)}
              className="flex items-center gap-3 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 hover:border-gray-200 dark:hover:border-gray-600 transition-all text-left group"
            >
              <div className={`p-2 rounded-lg bg-gray-50 dark:bg-gray-700/50 ${action.accent}`}>
                <action.icon className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {action.label}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {action.desc}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-300 dark:text-gray-600 group-hover:text-gray-400 dark:group-hover:text-gray-500 transition flex-shrink-0" />
            </button>
          ))}
        </div>
      )}

      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
          Members
        </h3>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search members..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:ring-2 focus:ring-[#13A89E] focus:border-transparent"
            />
          </div>
          <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg self-start">
            {filters.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition whitespace-nowrap ${
                  filter === f.key
                    ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                    : 'text-gray-500 dark:text-gray-400'
                }`}
              >
                {f.label}
                <span className="ml-1 opacity-60">{f.count}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700/50 overflow-hidden">
          {filtered.map((m, i) => {
            const overall = m.rating?.overallRating
            return (
              <motion.button
                key={m._id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: Math.min(i * 0.02, 0.3) }}
                onClick={() => navigate(`/members/${m._id}`)}
                className="w-full flex items-center gap-3 p-3.5 hover:bg-gray-50 dark:hover:bg-gray-750 transition text-left group"
              >
                {m.profilePicture ? (
                  <img src={m.profilePicture} alt="" className="w-10 h-10 rounded-full object-cover flex-shrink-0" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                      {m.firstName[0]}{m.lastName[0]}
                    </span>
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                    {m.firstName} {m.lastName}
                  </p>
                  <div className="flex items-center gap-3 mt-0.5">
                    {m.isActive ? (
                      <span className="inline-flex items-center gap-0.5 text-xs text-emerald-600 dark:text-emerald-400">
                        <UserCheck className="w-3 h-3" /> Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 text-xs text-red-600 dark:text-red-400">
                        <UserX className="w-3 h-3" /> Inactive
                      </span>
                    )}
                    <span className="text-xs text-gray-400 dark:text-gray-500">
                      {m.weeksPresent}/{m.weeksExpected}w
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {overall != null ? (
                    <span className="inline-flex items-center gap-1 px-2 py-1 bg-amber-50 dark:bg-amber-900/30 rounded-lg">
                      <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                      <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">{overall}</span>
                    </span>
                  ) : (
                    <span className="text-xs text-gray-400 dark:text-gray-500">—</span>
                  )}
                  <ChevronRight className="w-4 h-4 text-gray-300 dark:text-gray-600 group-hover:text-gray-400 transition" />
                </div>
              </motion.button>
            )
          })}
          {filtered.length === 0 && (
            <div className="py-12 text-center text-sm text-gray-500 dark:text-gray-400">
              {search || filter !== 'all'
                ? 'No members match your filter'
                : 'No members in this group'}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function DirectorUnitsListing({
  ministry,
  linkedUnits,
  onSelectUnit,
}: {
  ministry: LeaderGroup
  linkedUnits: LinkedUnit[]
  onSelectUnit: (unit: LinkedUnit) => void
}) {
  const totalMembers = linkedUnits.reduce((s, u) => s + (u.currentMemberCount || u.members?.length || 0), 0)

  const statCards = [
    { label: 'Units', value: linkedUnits.length, color: 'text-[#13A89E]', bg: 'bg-[#E7F4F2]' },
    { label: 'Total Members', value: totalMembers, color: 'text-[#0F2441]', bg: 'bg-gray-50 dark:bg-gray-800/50' },
  ]

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        {statCards.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            className={`${s.bg} rounded-xl p-4 border border-gray-100 dark:border-gray-700/50`}
          >
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              {s.label}
            </p>
            <p className={`text-2xl font-bold mt-1 ${s.color}`}>{s.value}</p>
          </motion.div>
        ))}
      </div>

      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
          Units under {ministry.name}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {linkedUnits.map((unit, i) => {
            const memberCount = unit.currentMemberCount || unit.members?.length || 0
            return (
              <motion.button
                key={unit._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => onSelectUnit(unit)}
                className="flex items-center gap-4 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 hover:border-[#13A89E]/30 hover:shadow-sm transition-all text-left group"
              >
                <div className="w-11 h-11 rounded-xl bg-[#E7F4F2] dark:bg-[#13A89E]/10 flex items-center justify-center flex-shrink-0">
                  <Building2 className="w-5 h-5 text-[#13A89E]" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    {unit.name}
                  </p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {memberCount} member{memberCount !== 1 ? 's' : ''}
                    </span>
                    {unit.unitHead && (
                      <span className="text-xs text-gray-400 dark:text-gray-500">
                        Lead: {unit.unitHead.firstName} {unit.unitHead.lastName}
                      </span>
                    )}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-300 dark:text-gray-600 group-hover:text-[#13A89E] transition flex-shrink-0" />
              </motion.button>
            )
          })}
        </div>

        {linkedUnits.length === 0 && (
          <div className="text-center py-12 text-sm text-gray-500 dark:text-gray-400">
            <Building2 className="w-10 h-10 mx-auto mb-2 opacity-40" />
            <p>No units linked to this ministry</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default function MyUnit() {
  const [activeTab, setActiveTab] = useState<Tab>('overview')
  const [groups, setGroups] = useState<LeaderGroup[]>([])
  const [selectedGroup, setSelectedGroup] = useState<LeaderGroup | null>(null)
  const [loading, setLoading] = useState(true)
  const [members, setMembers] = useState<GroupMemberWithRating[]>([])
  const [membersLoading, setMembersLoading] = useState(false)

  // For directors: track which unit they've drilled into
  const [selectedUnit, setSelectedUnit] = useState<LinkedUnit | null>(null)

  const isMinistryGroup = selectedGroup?.type === 'ministry' || selectedGroup?.type === 'committee'
  const linkedUnits: LinkedUnit[] = (selectedGroup as any)?.linkedUnits || []
  const isDirectorView = isMinistryGroup && linkedUnits.length > 0

  useEffect(() => {
    workforceRatingService
      .getMyGroups()
      .then((g) => {
        setGroups(g)
        if (g.length === 1) setSelectedGroup(g[0])
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  // For non-director or when a unit is selected: load members
  const activeGroupId = isDirectorView && selectedUnit ? selectedUnit._id : selectedGroup?._id
  useEffect(() => {
    if (!activeGroupId) return
    // For directors on ministry overview (no unit selected), don't load members
    if (isDirectorView && !selectedUnit) return
    setMembersLoading(true)
    const now = new Date()
    workforceRatingService
      .getGroupMembers(activeGroupId, now.getMonth() + 1, now.getFullYear())
      .then(setMembers)
      .catch(() => {})
      .finally(() => setMembersLoading(false))
  }, [activeGroupId, isDirectorView, selectedUnit])

  const tabs: { key: Tab; label: string; icon: typeof Users }[] = isDirectorView
    ? [
        { key: 'overview', label: 'Overview', icon: BarChart3 },
        { key: 'ratings', label: 'Ratings', icon: Star },
        { key: 'apps', label: 'Apps', icon: LayoutGrid },
      ]
    : [
        { key: 'overview', label: 'Overview', icon: BarChart3 },
        { key: 'ratings', label: 'Ratings', icon: Star },
        { key: 'apps', label: 'Apps', icon: LayoutGrid },
      ]

  if (loading) {
    return (
      <Layout title="My Group" subtitle="Loading your group...">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-[#13A89E]" />
        </div>
      </Layout>
    )
  }

  if (groups.length === 0) {
    return (
      <Layout title="My Group" subtitle="Manage your group members and ratings">
        <div className="text-center py-20 text-gray-500 dark:text-gray-400">
          <Users className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p className="text-lg font-medium">No groups assigned</p>
          <p className="text-sm mt-1">
            You are not currently assigned as a leader of any group.
          </p>
        </div>
      </Layout>
    )
  }

  const handleBackToUnits = () => {
    setSelectedUnit(null)
    setActiveTab('overview')
    setMembers([])
  }

  const handleSelectUnit = (unit: LinkedUnit) => {
    setSelectedUnit(unit)
    setActiveTab('overview')
  }

  const subtitle = isDirectorView
    ? selectedUnit
      ? `${selectedUnit.name} · ${members.length} members`
      : `${selectedGroup?.name} Ministry · ${linkedUnits.length} units`
    : selectedGroup
      ? `${selectedGroup.type.charAt(0).toUpperCase() + selectedGroup.type.slice(1)} · ${members.length} members`
      : 'Select a group to manage'

  const title = isDirectorView
    ? selectedUnit
      ? selectedUnit.name
      : selectedGroup?.name || 'My Group'
    : selectedGroup
      ? selectedGroup.name
      : 'My Group'

  return (
    <Layout title={title} subtitle={subtitle}>
      <div className="space-y-5">
        {/* Group selector (only if multiple groups) */}
        {groups.length > 1 && !selectedUnit && (
          <div className="flex gap-2 flex-wrap">
            {groups.map((g) => (
              <button
                key={g._id}
                onClick={() => {
                  setSelectedGroup(g)
                  setSelectedUnit(null)
                  setActiveTab('overview')
                }}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  selectedGroup?._id === g._id
                    ? 'bg-[#13A89E] text-white shadow-sm'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                {g.name}
              </button>
            ))}
          </div>
        )}

        {/* Director view: back button when drilled into a unit */}
        {isDirectorView && selectedUnit && (
          <button
            onClick={handleBackToUnits}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#13A89E] hover:text-[#0A544F] transition"
          >
            <ChevronLeft className="w-4 h-4" />
            Back to {selectedGroup?.name} units
          </button>
        )}

        {selectedGroup && (
          <>
            {/* Director ministry view: show units listing or apps */}
            {isDirectorView && !selectedUnit && (
              <>
                <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg overflow-x-auto">
                  {([
                    { key: 'overview' as Tab, label: 'Overview', icon: BarChart3 },
                    { key: 'apps' as Tab, label: 'Apps', icon: LayoutGrid },
                  ]).map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key)}
                      className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-md transition-all whitespace-nowrap ${
                        activeTab === tab.key
                          ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                          : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                      }`}
                    >
                      <tab.icon className="w-4 h-4" />
                      {tab.label}
                    </button>
                  ))}
                </div>
                <Suspense fallback={<PageLoader />}>
                  {activeTab === 'apps' ? (
                    <UnitApps />
                  ) : (
                    <DirectorUnitsListing
                      ministry={selectedGroup}
                      linkedUnits={linkedUnits}
                      onSelectUnit={handleSelectUnit}
                    />
                  )}
                </Suspense>
              </>
            )}

            {/* Unit/district view or director drilled into a unit */}
            {(!isDirectorView || selectedUnit) && (
              <>
                <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg overflow-x-auto">
                  {tabs.map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key)}
                      className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-md transition-all whitespace-nowrap ${
                        activeTab === tab.key
                          ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                          : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                      }`}
                    >
                      <tab.icon className="w-4 h-4" />
                      {tab.label}
                    </button>
                  ))}
                </div>

                <Suspense fallback={<PageLoader />}>
                  {activeTab === 'overview' && (
                    <UnitOverview
                      groupId={activeGroupId!}
                      members={members}
                      loading={membersLoading}
                      onNavigate={setActiveTab}
                      isDirectorView={isDirectorView}
                    />
                  )}
                  {activeTab === 'ratings' && (
                    <UnitWorkforceRating
                      groupId={activeGroupId!}
                      groupName={selectedUnit?.name || selectedGroup.name}
                    />
                  )}
                  {activeTab === 'apps' && <UnitApps />}
                </Suspense>
              </>
            )}
          </>
        )}

        {!selectedGroup && groups.length > 1 && (
          <div className="text-center py-16 text-gray-500 dark:text-gray-400">
            <Users className="w-10 h-10 mx-auto mb-2 opacity-40" />
            <p>Select a group above to get started</p>
          </div>
        )}
      </div>
    </Layout>
  )
}
