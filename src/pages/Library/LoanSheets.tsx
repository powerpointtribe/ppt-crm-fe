import { useEffect, useRef, useState } from 'react'
import { Check, Loader2, X } from 'lucide-react'
import { Sheet, field, fieldLabel, primaryButton, quietButton } from '@/components/ui/Kit'
import { SearchBox } from '@/components/ui/Listing'
import { libraryService, type Book, type Loan } from '@/services/library'
import { membersService } from '@/services/members-unified'
import { showToast } from '@/utils/toast'
import { Cover, day, errorOf, inDays } from './parts'

const optional = <span className="font-normal text-gray-400">(optional)</span>
const PERIODS = [
  { label: '1 week', days: 7 },
  { label: '2 weeks', days: 14 },
  { label: '3 weeks', days: 21 },
  { label: '1 month', days: 30 },
]

function DueDate({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <div>
      <label htmlFor="loan-due" className={fieldLabel}>{label}</label>
      <input id="loan-due" type="date" min={inDays(0)} value={value} onChange={(e) => onChange(e.target.value)} className={field} />
      <div className="mt-2 flex flex-wrap gap-1.5">
        {PERIODS.map((p) => {
          const v = inDays(p.days)
          return (
            <button
              key={p.label}
              type="button"
              onClick={() => onChange(v)}
              className={`h-7 px-2.5 rounded-full border text-xs font-medium transition ${
                value === v
                  ? 'border-[#13A89E] bg-[#E7F4F2] dark:bg-teal-900/20 text-[#0f8f86]'
                  : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-[#13A89E]/40'
              }`}
            >
              {p.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** A search box that settles on one pick, shown as a removable row. */
function Picker<T extends { _id: string }>({
  label,
  placeholder,
  picked,
  onPick,
  search,
  render,
}: {
  label: string
  placeholder: string
  picked: T | null
  onPick: (v: T | null) => void
  search: (q: string) => Promise<T[]>
  render: (v: T) => { title: string; hint?: string; disabled?: string }
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<T[] | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>()

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current)
    const q = query.trim()
    if (!q || picked) {
      setResults(null)
      return
    }
    timer.current = setTimeout(() => {
      search(q).then(setResults).catch(() => setResults([]))
    }, 300)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [query, picked, search])

  if (picked) {
    const r = render(picked)
    return (
      <div>
        <span className={fieldLabel}>{label}</span>
        <div className="flex items-center gap-2 h-9 px-3 rounded-lg bg-[#F3FAF9] dark:bg-teal-900/10 border border-[#13A89E]/30">
          <Check className="w-3.5 h-3.5 text-[#13A89E] flex-shrink-0" />
          <p className="min-w-0 flex-1 text-sm text-gray-900 dark:text-white truncate">
            {r.title}
            {r.hint && <span className="text-gray-500 dark:text-gray-400"> · {r.hint}</span>}
          </p>
          <button type="button" onClick={() => onPick(null)} aria-label={`Change ${label.toLowerCase()}`} className="text-gray-400 hover:text-red-500">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    )
  }
  return (
    <div>
      <span className={fieldLabel}>{label}</span>
      <SearchBox value={query} onChange={setQuery} placeholder={placeholder} />
      {results && (
        <div className="mt-1 rounded-lg border border-gray-100 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700 overflow-hidden">
          {results.length === 0 ? (
            <p className="px-3 py-2 text-xs text-gray-500 dark:text-gray-400">No match.</p>
          ) : (
            results.map((v) => {
              const r = render(v)
              return (
                <button
                  key={v._id}
                  type="button"
                  disabled={!!r.disabled}
                  onClick={() => {
                    onPick(v)
                    setQuery('')
                  }}
                  className="w-full flex items-baseline justify-between gap-3 px-3 py-2 text-left hover:bg-gray-50 dark:hover:bg-gray-700/40 disabled:opacity-50 disabled:hover:bg-transparent"
                >
                  <span className="min-w-0 text-sm text-gray-900 dark:text-white truncate">{r.title}</span>
                  <span className="text-[11px] text-gray-500 dark:text-gray-400 flex-shrink-0">{r.disabled || r.hint}</span>
                </button>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}

/** Lend a copy. Opened from a book, the book is already chosen. */
export function LendSheet({
  campusId,
  book: given,
  onClose,
  onDone,
}: {
  campusId: string
  book?: Book
  onClose: () => void
  onDone: () => void
}) {
  const [book, setBook] = useState<Book | null>(given || null)
  const [member, setMember] = useState<any | null>(null)
  const [dueDate, setDueDate] = useState(inDays(14))
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  const searchBooks = useRef((q: string) => libraryService.books(campusId, { search: q, limit: 6 }).then((r) => r.data)).current
  const searchMembers = useRef((q: string) => membersService.getMembers({ search: q, limit: 6, page: 1 }).then((r) => r.items as any[])).current

  const problem = !book ? 'Choose the book' : !member ? 'Choose who is borrowing' : !dueDate ? 'Pick a due date' : ''

  const submit = async () => {
    if (problem || saving || !book) return
    setSaving(true)
    try {
      await libraryService.lend({ book: book._id, member: member._id, dueDate, notes: notes.trim() })
      showToast.success(`Lent to ${member.firstName}`)
      onDone()
    } catch (err) {
      showToast.error(errorOf(err, 'Could not lend the book'))
      setSaving(false)
    }
  }

  return (
    <Sheet
      title="Lend a book"
      hint="One copy to one member, until the due date."
      onClose={onClose}
      onSubmit={submit}
      footer={
        <>
          <button type="button" onClick={onClose} className={quietButton}>Cancel</button>
          <button type="submit" disabled={!!problem || saving} className={primaryButton}>
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Lend book
          </button>
        </>
      }
    >
      {given ? (
        <div className="flex items-center gap-3">
          <Cover book={given} />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{given.title}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
              {given.author} · {given.availableQuantity} of {given.totalQuantity} on the shelf
            </p>
          </div>
        </div>
      ) : (
        <Picker<Book>
          label="Book"
          placeholder="Search by title or author"
          picked={book}
          onPick={setBook}
          search={searchBooks}
          render={(b) => ({
            title: b.title,
            hint: `${b.author} · ${b.availableQuantity} left`,
            disabled: b.availableQuantity <= 0 ? 'All out' : undefined,
          })}
        />
      )}
      <Picker<any>
        label="Who is borrowing"
        placeholder="Search a member by name"
        picked={member}
        onPick={setMember}
        search={searchMembers}
        render={(m) => ({ title: `${m.firstName} ${m.lastName}`, hint: m.phone || m.email })}
      />
      <DueDate value={dueDate} onChange={setDueDate} label="Due back" />
      <div>
        <label htmlFor="loan-note" className={fieldLabel}>Note {optional}</label>
        <input id="loan-note" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} className={field} />
      </div>
    </Sheet>
  )
}

/** Take a book back (or record it lost), or give the member more time. */
export function LoanSheet({
  loan,
  mode,
  onClose,
  onDone,
}: {
  loan: Loan
  mode: 'return' | 'renew'
  onClose: () => void
  onDone: () => void
}) {
  const [lost, setLost] = useState(false)
  const [note, setNote] = useState('')
  const [dueDate, setDueDate] = useState(inDays(14))
  const [saving, setSaving] = useState(false)
  const who = loan.member ? `${loan.member.firstName} ${loan.member.lastName}` : 'the member'

  const submit = async () => {
    if (saving) return
    setSaving(true)
    try {
      if (mode === 'renew') {
        await libraryService.renew(loan._id, dueDate)
        showToast.success('Due date moved')
      } else {
        await libraryService.returnLoan(loan._id, { lost, note: note.trim() })
        showToast.success(lost ? 'Recorded as lost' : 'Book returned')
      }
      onDone()
    } catch (err) {
      showToast.error(errorOf(err, 'Could not save'))
      setSaving(false)
    }
  }

  return (
    <Sheet
      title={mode === 'renew' ? 'Give more time' : 'Take the book back'}
      hint={`${loan.book?.title || 'Book'} · with ${who} since ${day(loan.borrowDate)}`}
      onClose={onClose}
      onSubmit={submit}
      footer={
        <>
          <button type="button" onClick={onClose} className={quietButton}>Cancel</button>
          <button type="submit" disabled={saving || (mode === 'renew' && !dueDate)} className={primaryButton}>
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {mode === 'renew' ? 'Save new date' : lost ? 'Record as lost' : 'Mark returned'}
          </button>
        </>
      }
    >
      {mode === 'renew' ? (
        <DueDate value={dueDate} onChange={setDueDate} label={`New due date (was ${day(loan.dueDate)})`} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { key: false, label: 'It came back' },
              { key: true, label: 'It is lost' },
            ].map((o) => (
              <button
                key={String(o.key)}
                type="button"
                aria-pressed={lost === o.key}
                onClick={() => setLost(o.key)}
                className={`h-9 rounded-lg border text-sm font-medium transition ${
                  lost === o.key
                    ? o.key
                      ? 'border-red-300 bg-red-50 dark:bg-red-900/20 text-red-600'
                      : 'border-[#13A89E] bg-[#E7F4F2] dark:bg-teal-900/20 text-[#0f8f86]'
                    : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
          {lost && (
            <p className="text-xs text-gray-500 dark:text-gray-400">
              The loan is closed and the library will own one copy fewer.
            </p>
          )}
          <div>
            <label htmlFor="return-note" className={fieldLabel}>Note {optional}</label>
            <input
              id="return-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={300}
              placeholder={lost ? 'What happened' : 'e.g. Cover slightly torn'}
              className={field}
            />
          </div>
        </>
      )}
    </Sheet>
  )
}
