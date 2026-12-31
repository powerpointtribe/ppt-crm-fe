import { CalendarPlus, Undo2 } from 'lucide-react'
import { card, iconButton, quietButton } from '@/components/ui/Kit'
import { type Loan } from '@/services/library'
import { Cover, day, DueLabel } from './parts'

/** One loan. `show` picks what leads the row: the book, or the member. */
export default function LoanRow({
  loan,
  show = 'book',
  onOpenBook,
  onReturn,
  onRenew,
}: {
  loan: Loan
  show?: 'book' | 'member'
  onOpenBook?: () => void
  onReturn?: () => void
  onRenew?: () => void
}) {
  const who = loan.member ? `${loan.member.firstName} ${loan.member.lastName}` : 'Unknown member'
  const open = loan.status === 'borrowed'
  return (
    <div className={`flex flex-wrap sm:flex-nowrap items-center gap-3 p-3.5 ${card}`}>
      {show === 'book' && loan.book && <Cover book={loan.book} />}
      <button type="button" onClick={onOpenBook} disabled={!onOpenBook} className="min-w-0 flex-1 text-left">
        <p className={`text-sm font-semibold text-gray-900 dark:text-white truncate ${onOpenBook ? 'hover:text-[#13A89E]' : ''}`}>
          {show === 'book' ? loan.book?.title || 'Deleted book' : who}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
          {show === 'book' ? `With ${who}` : loan.member?.phone || loan.member?.email || 'Member'} · since {day(loan.borrowDate)}
          {loan.renewals > 0 ? ` · extended ${loan.renewals}×` : ''}
          {loan.returnNote ? ` · ${loan.returnNote}` : loan.notes ? ` · ${loan.notes}` : ''}
        </p>
      </button>
      <DueLabel loan={loan} />
      {open && (onRenew || onReturn) && (
        <div className="flex items-center gap-1.5 w-full sm:w-auto justify-end">
          {onRenew && (
            <button type="button" onClick={onRenew} aria-label="Give more time" title="Give more time" className={`${iconButton} h-8 w-8`}>
              <CalendarPlus className="w-3.5 h-3.5" />
            </button>
          )}
          {onReturn && (
            <button type="button" onClick={onReturn} className={`${quietButton} h-8`}>
              <Undo2 className="w-3.5 h-3.5" />
              Return
            </button>
          )}
        </div>
      )}
    </div>
  )
}
