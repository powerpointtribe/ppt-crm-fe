import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Archive, ArchiveRestore, ArrowLeft, Globe, ArrowUpRight, History, Pencil, Trash2 } from 'lucide-react'
import Layout from '@/components/Layout'
import { card, Chip, EmptyState, iconButton, ListSkeleton, naira, primaryButton, quietButton } from '@/components/ui/Kit'
import { ListFooter, usePaging } from '@/components/ui/Listing'
import { useAuth } from '@/contexts/AuthContext-unified'
import { libraryService, type Book, type BookCategory, type Loan } from '@/services/library'
import { showToast } from '@/utils/toast'
import BookSheet from './BookSheet'
import LoanRow from './LoanRow'
import { LendSheet, LoanSheet } from './LoanSheets'
import { Cover, day, errorOf, shelfState } from './parts'

export default function BookDetail() {
  const { id = '' } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { hasPermission } = useAuth()

  const [book, setBook] = useState<Book | null>(null)
  const [missing, setMissing] = useState(false)
  const [categories, setCategories] = useState<BookCategory[]>([])
  const [loans, setLoans] = useState<Loan[] | null>(null)
  const [total, setTotal] = useState(0)
  const [version, setVersion] = useState(0)
  const [editing, setEditing] = useState(false)
  const [lending, setLending] = useState(false)
  const [acting, setActing] = useState<{ loan: Loan; mode: 'return' | 'renew' } | null>(null)
  const paging = usePaging(total, id)

  const canEdit = hasPermission('library:update-book')
  const canDelete = hasPermission('library:delete-book')
  const canLend = hasPermission('library:create-borrowing')
  const canReturn = hasPermission('library:return-book')
  const canSeeLoans = hasPermission('library:view-borrowings')

  const load = useCallback(() => {
    libraryService
      .book(id)
      .then((b) => {
        setBook(b)
        libraryService.categories(b.branch).then(setCategories).catch(() => {})
      })
      .catch(() => setMissing(true))
  }, [id])

  useEffect(load, [load, version])

  useEffect(() => {
    if (!book || !canSeeLoans) return
    let cancelled = false
    libraryService
      .loans(book.branch, { book: book._id, page: paging.page, limit: paging.size })
      .then((r) => {
        if (cancelled) return
        setLoans(r.data)
        setTotal(r.total)
      })
      .catch(() => !cancelled && setLoans([]))
    return () => {
      cancelled = true
    }
  }, [book, canSeeLoans, paging.page, paging.size])

  const back = () => navigate('/library')
  const changed = () => {
    paging.setPage(1)
    setVersion((v) => v + 1)
  }

  if (missing) {
    return (
      <Layout title="Book Library">
        <EmptyState
          icon={Archive}
          title="Book not found"
          hint="It may have been deleted, or it belongs to another campus."
          action={<button type="button" onClick={back} className={quietButton}>Back to the library</button>}
        />
      </Layout>
    )
  }
  if (!book) {
    return (
      <Layout title="Book Library">
        <ListSkeleton rows={3} />
      </Layout>
    )
  }

  const state = shelfState(book)
  const out = book.totalQuantity - book.availableQuantity

  const remove = async () => {
    if (!window.confirm(`Remove "${book.title}"? A book that has been borrowed is archived, not deleted.`)) return
    try {
      const { archived } = await libraryService.removeBook(book._id)
      showToast.success(archived ? 'Book archived' : 'Book deleted')
      if (archived) setVersion((v) => v + 1)
      else back()
    } catch (err) {
      showToast.error(errorOf(err, 'Could not remove the book'))
    }
  }

  const patch = async (body: Parameters<typeof libraryService.updateBook>[1], done: string) => {
    try {
      await libraryService.updateBook(book._id, body)
      showToast.success(done)
      setVersion((v) => v + 1)
    } catch (err) {
      showToast.error(errorOf(err, 'Could not save'))
    }
  }

  const facts: [string, string | undefined | null][] = [
    ['Category', book.category?.name],
    ['Shelf', book.location],
    ['Price', book.price ? naira(book.price) : undefined],
    ['Publisher', book.publisher],
    ['Year', book.publishedYear ? String(book.publishedYear) : undefined],
    ['ISBN', book.isbn],
    ['Times borrowed', String(book.timesBorrowed ?? 0)],
    ['Added', day(book.createdAt)],
  ]

  return (
    <Layout title={book.title} subtitle={book.author}>
      <div className="space-y-4">
        <div className={`p-4 ${card}`}>
          <div className="flex flex-wrap items-start gap-4">
            <button
              type="button"
              onClick={back}
              aria-label="Back to the library"
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-[#13A89E]/40 hover:text-[#13A89E] transition flex-shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <Cover book={book} size="lg" />
            <div className="min-w-0 flex-1 basis-48">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="text-base font-semibold text-gray-900 dark:text-white">{book.title}</h2>
                {book.archived && <Chip>Archived</Chip>}
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400">{book.author}</p>
              <div className="mt-3 flex flex-wrap items-end gap-x-6 gap-y-2">
                <div>
                  <p className="text-2xl font-semibold text-gray-900 dark:text-white tabular-nums leading-tight">
                    {book.availableQuantity} <span className="text-sm font-normal text-gray-400">of {book.totalQuantity}</span>
                  </p>
                  <p className={`flex items-center gap-1 text-[11px] font-medium ${state.tone}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${state.dot}`} />
                    {state.label}
                    {out > 0 && <span className="font-normal text-gray-400"> · {out} out</span>}
                  </p>
                </div>
                {!book.archived && (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={book.showOnWebsite}
                    disabled={!canEdit}
                    onClick={() => patch({ showOnWebsite: !book.showOnWebsite }, book.showOnWebsite ? 'Taken off the website' : 'Now on the website')}
                    className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full border text-xs font-medium transition ${
                      book.showOnWebsite
                        ? 'border-[#13A89E]/40 bg-[#E7F4F2] dark:bg-teal-900/20 text-[#0f8f86]'
                        : 'border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400'
                    } ${canEdit ? 'hover:border-[#13A89E]' : 'cursor-default'}`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    {book.showOnWebsite ? 'On the website' : 'Not on the website'}
                  </button>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 ml-auto">
              {canLend && !book.archived && (
                <button type="button" onClick={() => setLending(true)} disabled={book.availableQuantity <= 0} className={primaryButton}>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  Lend
                </button>
              )}
              {canEdit && !book.archived && (
                <button type="button" onClick={() => setEditing(true)} className={quietButton}>
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
              )}
              {canEdit && book.archived && (
                <button type="button" onClick={() => patch({ archived: false }, 'Book restored')} className={quietButton}>
                  <ArchiveRestore className="w-3.5 h-3.5" />
                  Restore
                </button>
              )}
              {canDelete && !book.archived && (
                <button type="button" onClick={remove} aria-label="Remove book" className={`${iconButton} hover:text-red-500 hover:border-red-200`}>
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
          {book.description && <p className="mt-4 text-sm text-gray-600 dark:text-gray-300 whitespace-pre-line">{book.description}</p>}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
          <section className={`p-4 ${card}`}>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Details</h3>
            <dl className="mt-2 divide-y divide-gray-100 dark:divide-gray-700">
              {facts
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-3 py-2 text-xs">
                    <dt className="text-gray-500 dark:text-gray-400">{k}</dt>
                    <dd className="font-medium text-gray-900 dark:text-white text-right">{v}</dd>
                  </div>
                ))}
            </dl>
          </section>

          <section className="lg:col-span-2 space-y-2 min-w-0">
            <h3 className="px-1 text-sm font-semibold text-gray-900 dark:text-white">Who has borrowed it</h3>
            {!canSeeLoans ? (
              <EmptyState icon={History} title="Loans are hidden" hint="Your role cannot view borrowings." />
            ) : loans === null ? (
              <ListSkeleton rows={3} />
            ) : loans.length === 0 ? (
              <EmptyState icon={History} title="Not borrowed yet" hint="Each loan of this book will be listed here." />
            ) : (
              <>
                {loans.map((l) => (
                  <LoanRow
                    key={l._id}
                    loan={l}
                    show="member"
                    onReturn={canReturn ? () => setActing({ loan: l, mode: 'return' }) : undefined}
                    onRenew={canLend ? () => setActing({ loan: l, mode: 'renew' }) : undefined}
                  />
                ))}
                <ListFooter total={total} paging={paging} noun="Loans" />
              </>
            )}
          </section>
        </div>
      </div>

      {editing && (
        <BookSheet
          campusId={book.branch}
          categories={categories}
          book={book}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false)
            setVersion((v) => v + 1)
          }}
        />
      )}
      {lending && (
        <LendSheet
          campusId={book.branch}
          book={book}
          onClose={() => setLending(false)}
          onDone={() => {
            setLending(false)
            changed()
          }}
        />
      )}
      {acting && (
        <LoanSheet
          loan={acting.loan}
          mode={acting.mode}
          onClose={() => setActing(null)}
          onDone={() => {
            setActing(null)
            changed()
          }}
        />
      )}
    </Layout>
  )
}
