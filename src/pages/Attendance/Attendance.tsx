import { useState, useEffect, lazy, Suspense } from 'react'
import { ClipboardCheck, Calendar, Users, MapPin } from 'lucide-react'
import Layout from '@/components/Layout'
import PageLoader from '@/components/PageLoader'
import { useAuth } from '@/contexts/AuthContext-unified'
import { serviceAttendanceService } from '@/services/service-attendance'
import { useCampus } from '@/hooks/useCampus'

const AttendanceHome = lazy(() => import('./AttendanceHome'))
const AttendanceGroups = lazy(() => import('./AttendanceGroups'))
const ServiceSchedulesTab = lazy(() => import('./ServiceSchedulesTab'))

type Tab = 'sessions' | 'groups' | 'schedules'

export default function Attendance() {
  const { isAdmin } = useAuth()
  const campus = useCampus()
  const [activeTab, setActiveTab] = useState<Tab>('sessions')
  const [isLeader, setIsLeader] = useState(false)

  useEffect(() => {
    if (!isAdmin) {
      serviceAttendanceService
        .getMyGroups()
        .then((g) => {
          if (g.length > 0) setIsLeader(true)
        })
        .catch(() => {})
    }
  }, [isAdmin])

  const tabs: { key: Tab; label: string; icon: typeof ClipboardCheck }[] = [
    { key: 'sessions', label: 'Attendance', icon: ClipboardCheck },
    { key: 'groups', label: 'Groups', icon: Users },
    ...(isAdmin || isLeader
      ? [{ key: 'schedules' as Tab, label: isLeader ? 'My Schedules' : 'Schedules', icon: Calendar }]
      : []),
  ]

  return (
    <Layout title="Attendance" subtitle="Services and group meetings">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg overflow-x-auto max-w-full">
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

          {activeTab !== 'schedules' && campus.canPick && campus.options.length > 0 && (
            <label className="relative inline-flex items-center">
              <MapPin className="absolute left-2.5 w-3.5 h-3.5 text-[#13A89E] pointer-events-none" />
              <select
                value={campus.campusId}
                onChange={(e) => campus.setCampusId(e.target.value)}
                aria-label="Campus"
                className="h-9 pl-8 pr-7 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-medium text-gray-700 dark:text-gray-200 outline-none focus:border-[#13A89E]"
              >
                {campus.options.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <Suspense fallback={<PageLoader />}>
          {activeTab === 'sessions' && <AttendanceHome campus={campus} />}
          {activeTab === 'groups' && <AttendanceGroups campus={campus} />}
          {activeTab === 'schedules' && <ServiceSchedulesTab />}
        </Suspense>
      </div>
    </Layout>
  )
}
