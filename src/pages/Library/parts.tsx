import { AlertTriangle, BookOpen, Check, Clock } from 'lucide-react'
import { daysLeft, isOverdue, type Book, type Loan } from '@/services/library'

export const day = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export const errorOf = (err: any, fallback: string) => {
  const msg = err?.response?.data?.message
  return Array.isArray(msg) ? msg[0] : msg || fallback
}

/** Local YYYY-MM-DD, `n` days from today. */
export const inDays = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** The cover, or a spine-like tile in the category colour when there is none. */
export function Cover({
  book,
  size = 'sm',
}: {
  book: Pick<Book, 'title' | 'coverImage'> & { category?: { color: string } | null }
  size?: 'sm' | 'lg'
}) {
  const box = size === 'lg' ? 'w-24 h-32 rounded-xl' : 'w-10 h-14 rounded-md'
  const color = book.category?.color || '#13A89E'
  if (book.coverImage) {
    return <img src={book.coverImage} alt="" loading="lazy" className={`${box} object-cover flex-shrink-0 bg-gray-100 dark:bg-gray-700`} />
  }
  return (
    <div
      className={`${box} flex items-center justify-center flex-shrink-0 border-l-4`}
      style={{ backgroundColor: `${color}1F`, borderColor: color, color }}
      aria-hidden
    >
      <BookOpen className={size === 'lg' ? 'w-7 h-7' : 'w-4 h-4'} />
    </div>
  )
}

/** Where a book stands on the shelf. */
export function shelfState(book: Pick<Book, 'availableQuantity' | 'totalQuantity'>) {
  if (book.totalQuantity <= 0) return { label: 'No copies', tone: 'text-gray-500 dark:text-gray-400', dot: 'bg-gray-400' }
  if (book.availableQuantity <= 0) return { label: 'All out', tone: 'text-sky-600 dark:text-sky-400', dot: 'bg-sky-500' }
  return { label: 'On the shelf', tone: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500' }
}

/** "Due in 3 days", "5 days late", "Returned 2 Jan 2027", "Lost". */
export function DueLabel({ loan }: { loan: Loan }) {
  if (loan.status === 'returned') {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
        <Check className="w-3.5 h-3.5 text-emerald-500" />
        Returned {loan.returnDate ? day(loan.returnDate) : ''}
      </span>
    )
  }
  if (loan.status === 'lost') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5" />
        Lost
      </span>
    )
  }
  const left = daysLeft(loan)
  if (isOverdue(loan)) {
    const late = Math.max(1, -left + 1)
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-red-400 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5" />
        {late} {late === 1 ? 'day' : 'days'} late
      </span>
    )
  }
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs whitespace-nowrap ${
        left <= 3 ? 'font-medium text-amber-600 dark:text-amber-400' : 'text-gray-500 dark:text-gray-400'
      }`}
    >
      <Clock className="w-3.5 h-3.5" />
      {left <= 1 ? 'Due today' : `Due in ${left} days`}
    </span>
  )
}
