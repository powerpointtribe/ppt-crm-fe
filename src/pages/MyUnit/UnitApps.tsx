import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronRight, Lock } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext-unified'
import { APP_REGISTRY } from './appRegistry'

/**
 * Every app, for everyone. The ones a person cannot open are greyed out with a
 * lock, but still say what the app is for.
 */
export default function UnitApps() {
  const navigate = useNavigate()
  const { hasPermission } = useAuth()

  const apps = APP_REGISTRY.map((app) => ({ ...app, open: hasPermission(app.permission) })).sort(
    (a, b) => Number(b.open) - Number(a.open),
  )

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {apps.map((app, i) => {
        const links = app.open ? (app.links || []).filter((l) => hasPermission(l.permission)) : []
        return (
          <motion.div
            key={app.key}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className={
              app.open
                ? 'bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 hover:border-[#13A89E]/30 hover:shadow-sm transition-all'
                : 'bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-dashed border-gray-200 dark:border-gray-700'
            }
          >
            <button
              type="button"
              onClick={() => app.open && navigate(app.path)}
              disabled={!app.open}
              aria-label={app.open ? app.label : `${app.label}, locked. You do not have access.`}
              title={app.open ? undefined : 'Ask an administrator for access'}
              className="w-full flex items-start gap-4 p-4 text-left group disabled:cursor-not-allowed"
            >
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${
                  app.open ? app.bg : 'bg-gray-200/70 dark:bg-gray-700'
                }`}
              >
                <app.icon className={`w-5 h-5 ${app.open ? app.accent : 'text-gray-400'}`} />
              </div>
              <div className="min-w-0 flex-1">
                <p
                  className={`text-sm font-semibold transition-colors ${
                    app.open
                      ? 'text-gray-900 dark:text-white group-hover:text-[#13A89E]'
                      : 'text-gray-500 dark:text-gray-400'
                  }`}
                >
                  {app.label}
                </p>
                <p className={`text-xs mt-0.5 ${app.open ? 'text-gray-500 dark:text-gray-400' : 'text-gray-400 dark:text-gray-500'}`}>
                  {app.description}
                </p>
              </div>
              {app.open ? (
                <ChevronRight className="w-4 h-4 text-gray-300 dark:text-gray-600 group-hover:text-[#13A89E] transition flex-shrink-0 mt-1" />
              ) : (
                <Lock className="w-4 h-4 text-gray-400 flex-shrink-0 mt-1" aria-hidden />
              )}
            </button>
            {links.length > 0 && (
              <div className="flex flex-wrap gap-1.5 px-4 pb-3 pl-[76px] -mt-1">
                {links.map((l) => (
                  <button
                    key={l.path}
                    type="button"
                    onClick={() => navigate(l.path)}
                    className="h-6 px-2 rounded-md bg-gray-100 dark:bg-gray-700 text-[11px] font-medium text-gray-600 dark:text-gray-300 hover:bg-[#E7F4F2] hover:text-[#13A89E] transition"
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )
      })}
    </div>
  )
}
