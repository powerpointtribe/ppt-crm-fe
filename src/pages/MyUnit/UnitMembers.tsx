import { useState, useEffect } from 'react'
import { Search, Loader2, UserCheck, UserX } from 'lucide-react'
import { motion } from 'framer-motion'
import { workforceRatingService, GroupMemberWithRating } from '@/services/workforce-rating'

interface Props {
  groupId: string
}

export default function UnitMembers({ groupId }: Props) {
  const [members, setMembers] = useState<GroupMemberWithRating[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const now = new Date()
  const month = now.getMonth() + 1
  const year = now.getFullYear()

  useEffect(() => {
    setLoading(true)
    workforceRatingService
      .getGroupMembers(groupId, month, year)
      .then(setMembers)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [groupId, month, year])

  const filtered = members.filter((m) => {
    const q = search.toLowerCase()
    return (
      m.firstName.toLowerCase().includes(q) ||
      m.lastName.toLowerCase().includes(q) ||
      (m.email && m.email.toLowerCase().includes(q))
    )
  })

  const activeCount = members.filter((m) => m.isActive).length
  const inactiveCount = members.length - activeCount

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-4"
        >
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Total Members
          </p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {members.length}
          </p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-4"
        >
          <p className="text-sm text-emerald-600 dark:text-emerald-400">
            Active
          </p>
          <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
            {activeCount}
          </p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-4"
        >
          <p className="text-sm text-red-600 dark:text-red-400">Inactive</p>
          <p className="text-2xl font-bold text-red-700 dark:text-red-300">
            {inactiveCount}
          </p>
        </motion.div>
      </div>

      {/* Search */}
      {members.length > 6 && (
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search members..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      )}

      {/* Members list */}
      <div className="space-y-2">
        {filtered.map((m) => (
          <div
            key={m._id}
            className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700"
          >
            <div className="flex items-center gap-3 min-w-0">
              {m.profilePicture ? (
                <img
                  src={m.profilePicture}
                  alt=""
                  className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
                    {m.firstName[0]}
                    {m.lastName[0]}
                  </span>
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                  {m.firstName} {m.lastName}
                </p>
                {m.email && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    {m.email}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <span className="text-xs text-gray-400 dark:text-gray-500">
                {m.weeksPresent}/{m.weeksExpected}w
              </span>
              {m.isActive ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300">
                  <UserCheck className="w-3 h-3" /> Active
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300">
                  <UserX className="w-3 h-3" /> Inactive
                </span>
              )}
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="text-center py-8 text-sm text-gray-500 dark:text-gray-400">
            {search ? 'No members match your search' : 'No members in this group'}
          </p>
        )}
      </div>
    </div>
  )
}
