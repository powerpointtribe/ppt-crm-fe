import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X, type LucideIcon } from 'lucide-react'

/**
 * The compact look shared by the newer modules: card and button classes,
 * stat cards, chips, empty states and list skeletons.
 */

export const card =
  'bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700'

export const primaryButton =
  'inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg whitespace-nowrap bg-[#13A89E] hover:bg-[#0f8f86] text-white text-xs font-semibold transition disabled:opacity-40 disabled:hover:bg-[#13A89E]'

export const quietButton =
  'inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg whitespace-nowrap border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs font-medium text-gray-600 dark:text-gray-300 hover:border-[#13A89E]/40 hover:text-[#13A89E] transition disabled:opacity-40'

/** A square button that holds only an icon. Always give it an aria-label. */
export const iconButton =
  'inline-flex items-center justify-center h-9 w-9 flex-shrink-0 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:border-[#13A89E]/40 hover:text-[#13A89E] transition disabled:opacity-40'

export const field =
  'w-full h-9 px-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-900 dark:text-white placeholder:text-gray-400 focus:ring-2 focus:ring-[#13A89E]/30 focus:border-[#13A89E] outline-none'

export function StatCards({
  stats,
}: {
  stats: { label: string; value: ReactNode; icon: LucideIcon; hint?: string }[]
}) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {stats.map((st) => (
        <div key={st.label} className={`flex items-center gap-3 p-3.5 ${card}`}>
          <div className="w-11 h-11 rounded-xl bg-[#E7F4F2] dark:bg-[#13A89E]/10 flex items-center justify-center flex-shrink-0">
            <st.icon className="w-5 h-5 text-[#13A89E]" />
          </div>
          <div className="min-w-0">
            <p className="text-xl font-semibold text-gray-900 dark:text-white leading-tight tabular-nums">
              {st.value}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
              {st.label}
              {st.hint && <span className="hidden sm:inline"> · {st.hint}</span>}
            </p>
          </div>
        </div>
      ))}
    </div>
  )
}

export function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center h-[18px] px-1.5 rounded text-[10px] font-semibold uppercase tracking-wide bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300 flex-shrink-0">
      {children}
    </span>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  hint,
  action,
}: {
  icon: LucideIcon
  title: string
  hint?: string
  action?: ReactNode
}) {
  return (
    <div className={`py-10 px-4 text-center ${card}`}>
      <div className="w-11 h-11 mx-auto rounded-xl bg-gray-100 dark:bg-gray-700/60 flex items-center justify-center">
        <Icon className="w-5 h-5 text-gray-400" />
      </div>
      <p className="mt-3 text-sm font-semibold text-gray-900 dark:text-white">{title}</p>
      {hint && <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{hint}</p>}
      {action && <div className="mt-3 flex justify-center">{action}</div>}
    </div>
  )
}

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2" aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className={`flex items-center gap-3 p-3.5 ${card}`}>
          <div className="w-11 h-11 rounded-xl bg-gray-100 dark:bg-gray-700 animate-pulse" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-40 max-w-full rounded bg-gray-100 dark:bg-gray-700 animate-pulse" />
            <div className="h-2.5 w-24 rounded bg-gray-100 dark:bg-gray-700 animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  )
}

/** A sheet over the page: slides from the bottom on phones, centred on desktop. */
export function Sheet({
  title,
  hint,
  onClose,
  onSubmit,
  footer,
  children,
  wide = false,
}: {
  title: string
  hint?: string
  onClose: () => void
  onSubmit?: () => void
  footer?: ReactNode
  children: ReactNode
  wide?: boolean
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [onClose])

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-gray-900/50" onClick={onClose} aria-hidden />
      <form
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onSubmit={(e) => {
          e.preventDefault()
          onSubmit?.()
        }}
        className={`relative w-full ${wide ? 'sm:max-w-xl' : 'sm:max-w-md'} max-h-[92vh] flex flex-col bg-white dark:bg-gray-800 rounded-t-2xl sm:rounded-2xl shadow-xl`}
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-gray-100 dark:border-gray-700">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white truncate">{title}</h2>
            {hint && <p className="text-xs text-gray-500 dark:text-gray-400">{hint}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-3 overflow-y-auto">{children}</div>
        {footer && (
          <div className="flex justify-end gap-2 px-4 py-3 border-t border-gray-100 dark:border-gray-700">{footer}</div>
        )}
      </form>
    </div>,
    document.body,
  )
}

export const fieldLabel = 'block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1'

/** ₦12,500 — whole naira, the only currency the app shows. */
export const naira = (amount: number | null | undefined) =>
  `₦${Math.round(Number(amount) || 0).toLocaleString('en-NG')}`
