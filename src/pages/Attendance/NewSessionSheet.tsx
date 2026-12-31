import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { QrCode, X } from 'lucide-react'
import { CREATE_SERVICE_TYPES, ServiceType } from '@/services/service-attendance'
import type { Campus } from '@/hooks/useCampus'
import type { Session } from './SessionDetail'
import { field, primaryButton, quietButton } from './parts'

const today = () => new Date().toISOString().split('T')[0]

/** Pick the service to take attendance for, then open its check-in screen. */
export default function NewSessionSheet({
  campus,
  onClose,
  onStart,
}: {
  campus: Campus
  onClose: () => void
  onStart: (session: Session) => void
}) {
  const [date, setDate] = useState(today())
  const [type, setType] = useState<ServiceType>(ServiceType.SUNDAY_SERVICE)
  const [title, setTitle] = useState('')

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

  const needsTitle = type === ServiceType.OTHER
  const ready = !!campus.campusId && !!date && (!needsTitle || !!title.trim())
  const label = 'block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1'

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-gray-900/50" onClick={onClose} aria-hidden />
      <form
        role="dialog"
        aria-modal="true"
        aria-label="Take attendance"
        onSubmit={(e) => {
          e.preventDefault()
          if (!ready) return
          onStart({
            kind: 'service',
            serviceDate: `${date}T00:00:00.000Z`,
            serviceType: type,
            serviceTitle: title.trim() || null,
            groupId: null,
            groupName: null,
            groupType: null,
            totalPresent: 0,
            totalAbsent: 0,
            total: 0,
            rate: 0,
          })
        }}
        className="relative w-full sm:max-w-md bg-white dark:bg-gray-800 rounded-t-2xl sm:rounded-2xl shadow-xl"
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-gray-100 dark:border-gray-700">
          <div>
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Take attendance</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">Choose the service, then check people in.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          {campus.canPick && campus.options.length > 0 && (
            <div>
              <label htmlFor="att-campus" className={label}>Campus</label>
              <select
                id="att-campus"
                value={campus.campusId}
                onChange={(e) => campus.setCampusId(e.target.value)}
                className={field}
              >
                {campus.options.map((b) => (
                  <option key={b._id} value={b._id}>{b.name}</option>
                ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="att-date" className={label}>Date</label>
              <input
                id="att-date"
                type="date"
                value={date}
                max={today()}
                onChange={(e) => setDate(e.target.value)}
                className={field}
              />
            </div>
            <div>
              <label htmlFor="att-type" className={label}>Service</label>
              <select
                id="att-type"
                value={type}
                onChange={(e) => setType(e.target.value as ServiceType)}
                className={field}
              >
                {CREATE_SERVICE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="att-title" className={label}>
              Title {needsTitle ? '' : <span className="font-normal text-gray-400">(optional)</span>}
            </label>
            <input
              id="att-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={needsTitle ? 'What is this service called?' : 'e.g. Thanksgiving Sunday'}
              className={field}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 px-4 py-3 border-t border-gray-100 dark:border-gray-700">
          <button type="button" onClick={onClose} className={quietButton}>Cancel</button>
          <button type="submit" disabled={!ready} className={primaryButton}>
            <QrCode className="w-4 h-4" />
            Start check-in
          </button>
        </div>
      </form>
    </div>,
    document.body,
  )
}
