import { Users, AlertTriangle, CheckCircle } from 'lucide-react'
import { cn } from '@/utils/cn'

interface CapacityIndicatorProps {
  currentCount: number
  maxAttendees?: number
  allowWaitlist?: boolean
}

export default function CapacityIndicator({
  currentCount,
  maxAttendees,
  allowWaitlist = false,
}: CapacityIndicatorProps) {
  if (!maxAttendees) {
    return null
  }

  const spotsRemaining = Math.max(0, maxAttendees - currentCount)
  const percentFilled = Math.min(100, (currentCount / maxAttendees) * 100)
  const isFull = spotsRemaining === 0
  const isAlmostFull = percentFilled >= 80 && !isFull

  return (
    <div
      className={cn(
        'p-4 rounded-xl border',
        isFull
          ? 'bg-accent-50 border-accent-100'
          : isAlmostFull
          ? 'bg-sun/10 border-sun/30'
          : 'bg-primary-50 border-primary-100'
      )}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Users
            className={cn(
              'h-5 w-5',
              isFull
                ? 'text-accent-500'
                : isAlmostFull
                ? 'text-sun'
                : 'text-primary-500'
            )}
          />
          <span
            className={cn(
              'font-medium',
              isFull
                ? 'text-accent-600'
                : isAlmostFull
                ? 'text-ink/80'
                : 'text-ink/80'
            )}
          >
            {isFull ? (
              allowWaitlist ? (
                'Event Full - Waitlist Available'
              ) : (
                'Event Full'
              )
            ) : (
              `${spotsRemaining} spot${spotsRemaining !== 1 ? 's' : ''} remaining`
            )}
          </span>
        </div>
        <span
          className={cn(
            'text-sm font-medium',
            isFull
              ? 'text-accent-500'
              : isAlmostFull
              ? 'text-sun'
              : 'text-primary-500'
          )}
        >
          {currentCount} / {maxAttendees}
        </span>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-mist rounded-full h-2 overflow-hidden">
        <div
          className={cn(
            'h-full rounded-full transition-all duration-500',
            isFull
              ? 'bg-accent-500'
              : isAlmostFull
              ? 'bg-sun'
              : 'bg-primary-500'
          )}
          style={{ width: `${percentFilled}%` }}
        />
      </div>

      {/* Status Message */}
      {isFull && allowWaitlist && (
        <p className="text-xs text-accent-500 mt-2 flex items-center gap-1">
          <AlertTriangle className="h-3 w-3" />
          Registration will add you to the waitlist
        </p>
      )}
      {!isFull && isAlmostFull && (
        <p className="text-xs text-sun mt-2 flex items-center gap-1">
          <AlertTriangle className="h-3 w-3" />
          Limited spots available - Register soon!
        </p>
      )}
      {!isFull && !isAlmostFull && (
        <p className="text-xs text-primary-500 mt-2 flex items-center gap-1">
          <CheckCircle className="h-3 w-3" />
          Spots available
        </p>
      )}
    </div>
  )
}
