import { useState, useEffect, lazy, Suspense } from 'react'
import { Users, ClipboardCheck, Star, Loader2 } from 'lucide-react'
import Layout from '@/components/Layout'
import PageLoader from '@/components/PageLoader'
import { workforceRatingService } from '@/services/workforce-rating'

const UnitMembers = lazy(() => import('./UnitMembers'))
const UnitAttendance = lazy(() => import('./UnitAttendance'))
const UnitWorkforceRating = lazy(() => import('./UnitWorkforceRating'))

type Tab = 'members' | 'attendance' | 'ratings'

interface LeaderGroup {
  _id: string
  name: string
  type: string
  branch?: { _id: string; name: string }
}

export default function MyUnit() {
  const [activeTab, setActiveTab] = useState<Tab>('members')
  const [groups, setGroups] = useState<LeaderGroup[]>([])
  const [selectedGroup, setSelectedGroup] = useState<LeaderGroup | null>(null)
  const [loading, setLoading] = useState(true)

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

  const tabs: { key: Tab; label: string; icon: typeof Users }[] = [
    { key: 'members', label: 'Members', icon: Users },
    { key: 'attendance', label: 'Attendance', icon: ClipboardCheck },
    { key: 'ratings', label: 'Workforce Rating', icon: Star },
  ]

  if (loading) {
    return (
      <Layout title="My Group" subtitle="Loading your group...">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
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

  return (
    <Layout
      title={selectedGroup ? selectedGroup.name : 'My Unit'}
      subtitle={
        selectedGroup
          ? `${selectedGroup.type.charAt(0).toUpperCase() + selectedGroup.type.slice(1)} management`
          : 'Select a group to manage'
      }
    >
      <div className="space-y-5">
        {/* Group selector (only if multiple groups) */}
        {groups.length > 1 && (
          <div className="flex gap-2 flex-wrap">
            {groups.map((g) => (
              <button
                key={g._id}
                onClick={() => setSelectedGroup(g)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  selectedGroup?._id === g._id
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                {g.name}
              </button>
            ))}
          </div>
        )}

        {selectedGroup && (
          <>
            {/* Tab bar */}
            <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg w-fit">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-all ${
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

            {/* Tab content */}
            <Suspense fallback={<PageLoader />}>
              {activeTab === 'members' && (
                <UnitMembers groupId={selectedGroup._id} />
              )}
              {activeTab === 'attendance' && (
                <UnitAttendance
                  groupId={selectedGroup._id}
                  groupName={selectedGroup.name}
                  groupType={selectedGroup.type}
                />
              )}
              {activeTab === 'ratings' && (
                <UnitWorkforceRating
                  groupId={selectedGroup._id}
                  groupName={selectedGroup.name}
                />
              )}
            </Suspense>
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
