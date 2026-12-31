import { useState, useEffect, lazy, Suspense } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Users, Loader2, ChevronRight,
  ChevronLeft, Building2, LayoutGrid,
} from 'lucide-react'
import Layout from '@/components/Layout'
import PageLoader from '@/components/PageLoader'
import { workforceRatingService } from '@/services/workforce-rating'
import { motion } from 'framer-motion'

const UnitHome = lazy(() => import('./UnitHome'))
const UnitApps = lazy(() => import('./UnitApps'))

type Tab = 'members' | 'apps'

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
  // The tab lives in the address (?tab=apps), so a link or the back button lands on the right one.
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab: Tab = searchParams.get('tab') === 'apps' ? 'apps' : 'members'
  const setActiveTab = (tab: Tab) => setSearchParams(tab === 'apps' ? { tab } : {}, { replace: true })
  const [groups, setGroups] = useState<LeaderGroup[]>([])
  const [selectedGroup, setSelectedGroup] = useState<LeaderGroup | null>(null)
  const [loading, setLoading] = useState(true)
  const [memberCount, setMemberCount] = useState<number | null>(null)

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
        // Open on the first group, so the Members and Apps tabs are always there.
        if (g.length > 0) setSelectedGroup(g[0])
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const activeGroupId = isDirectorView && selectedUnit ? selectedUnit._id : selectedGroup?._id
  useEffect(() => setMemberCount(null), [activeGroupId])

  const tabs: { key: Tab; label: string; icon: typeof Users }[] = [
    { key: 'members', label: 'Members', icon: Users },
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

  // No group to lead: this page is still where a person's apps are.
  if (groups.length === 0) {
    return (
      <Layout title="My Group" subtitle="Locked apps need an administrator to give you access">
        <div className="space-y-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            You are not leading a group at the moment. Your apps are below.
          </p>
          <Suspense fallback={<div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-[#13A89E]" /></div>}>
            <UnitApps />
          </Suspense>
        </div>
      </Layout>
    )
  }

  const handleBackToUnits = () => {
    setSelectedUnit(null)
    setActiveTab('members')
  }

  const handleSelectUnit = (unit: LinkedUnit) => {
    setSelectedUnit(unit)
    setActiveTab('members')
  }

  const countLabel = memberCount == null ? 'Members' : `${memberCount} ${memberCount === 1 ? 'member' : 'members'}`
  const subtitle = isDirectorView
    ? selectedUnit
      ? `${selectedUnit.name} · ${countLabel}`
      : `${selectedGroup?.name} Ministry · ${linkedUnits.length} units`
    : selectedGroup
      ? `${selectedGroup.type.charAt(0).toUpperCase() + selectedGroup.type.slice(1)} · ${countLabel}`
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
                  setActiveTab('members')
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
                    { key: 'members' as Tab, label: 'Units', icon: Building2 },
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
                  {activeTab === 'members' && (
                    <UnitHome key={activeGroupId} groupId={activeGroupId!} onCount={setMemberCount} />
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
