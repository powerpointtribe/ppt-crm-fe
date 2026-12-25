import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  Loader2,
  UserCheck,
  UserX,
  Star,
  ChevronRight,
  Filter,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { GroupMemberWithRating } from '@/services/workforce-rating'

interface Props {
  groupId: string
  members: GroupMemberWithRating[]
  loading: boolean
}

type MemberFilter = 'all' | 'active' | 'inactive' | 'unrated'

export default function UnitMembers({ groupId, members, loading }: Props) {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<MemberFilter>('all')

  const filtered = members.filter((m) => {
    const q = search.toLowerCase()
    const matchesSearch =
      m.firstName.toLowerCase().includes(q) ||
      m.lastName.toLowerCase().includes(q) ||
      (m.email && m.email.toLowerCase().includes(q))

    if (!matchesSearch) return false

    switch (filter) {
      case 'active':
        return m.isActive
      case 'inactive':
        return !m.isActive
      case 'unrated':
        return !m.rating
      default:
        return true
    }
  })

  const activeCount = members.filter((m) => m.isActive).length
  const inactiveCount = members.length - activeCount
  const unratedCount = members.filter((m) => !m.rating).length

  const filters: { key: MemberFilter; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: members.length },
    { key: 'active', label: 'Active', count: activeCount },
    { key: 'inactive', label: 'Inactive', count: inactiveCount },
    { key: 'unrated', label: 'Unrated', count: unratedCount },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Search + Filter row */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search members..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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

      {/* Members list */}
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
              {/* Avatar */}
              {m.profilePicture ? (
                <img
                  src={m.profilePicture}
                  alt=""
                  className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    {m.firstName[0]}
                    {m.lastName[0]}
                  </span>
                </div>
              )}

              {/* Info */}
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

              {/* Rating badge */}
              <div className="flex items-center gap-2 flex-shrink-0">
                {overall != null ? (
                  <span className="inline-flex items-center gap-1 px-2 py-1 bg-amber-50 dark:bg-amber-900/30 rounded-lg">
                    <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                    <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                      {overall}
                    </span>
                  </span>
                ) : (
                  <span className="text-xs text-gray-400 dark:text-gray-500">
                    —
                  </span>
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
  )
}
