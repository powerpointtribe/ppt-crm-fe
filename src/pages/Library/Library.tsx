import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  BookCopy,
  BookOpen,
  ChevronRight,
  Globe,
  ArrowUpRight,
  History,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Tags,
  Trash2,
} from 'lucide-react'
import Layout from '@/components/Layout'
import {
  card,
  EmptyState,
  field,
  fieldLabel,
  ListSkeleton,
  primaryButton,
  quietButton,
  Sheet,
  StatCards,
} from '@/components/ui/Kit'
import { ListFooter, SearchBox, Segmented, usePaging } from '@/components/ui/Listing'
import { useAuth } from '@/contexts/AuthContext-unified'
import { useCampus } from '@/hooks/useCampus'
import {
  libraryService,
  copies,
  type Book,
  type BookCategory,
  type BookShow,
  type LibrarySummary,
  type Loan,
  type LoanStatus,
} from '@/services/library'
import { showToast } from '@/utils/toast'
import BookSheet from './BookSheet'
import LoanRow from './LoanRow'
import { LendSheet, LoanSheet } from './LoanSheets'
import { Cover, errorOf, shelfState } from './parts'

type Tab = 'books' | 'out' | 'history' | 'categories'
const TABS: Tab[] = ['books', 'out', 'history', 'categories']

export default function Library() {
  const campus = useCampus()
  const { campusId, campusName } = campus
  const { hasPermission } = useAuth()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = (TABS.includes(params.get('tab') as Tab) ? params.get('tab') : 'books') as Tab
  const setTab = (t: Tab) => setParams(t === 'books' ? {} : { tab: t }, { replace: true })

  const [summary, setSummary] = useState<LibrarySummary | null>(null)
  const [categories, setCategories] = useState<BookCategory[]>([])
  const [version, setVersion] = useState(0)
  const [adding, setAdding] = useState(false)
  const [lending, setLending] = useState(false)

  const canAdd = hasPermission('library:create-book')
  const canLend = hasPermission('library:create-borrowing')
  const canSeeLoans = hasPermission('library:view-borrowings')
  const refresh = useCallback(() => setVersion((v) => v + 1), [])

  useEffect(() => {
    if (!campusId) return
    let cancelled = false
    libraryService.summary(campusId).then((s) => !cancelled && setSummary(s)).catch(() => {})
    libraryService.categories(campusId).then((c) => !cancelled && setCategories(c)).catch(() => {})
    return () => {
      cancelled = true
    }
  }, [campusId, version])

  useEffect(() => setSummary(null), [campusId])

  const tabs: { key: Tab; label: string; icon: typeof BookOpen; count?: number }[] = [
    { key: 'books', label: 'Books', icon: BookOpen },
    ...(canSeeLoans
      ? [
          { key: 'out' as Tab, label: 'Out now', icon: ArrowUpRight, count: summary?.out },
          { key: 'history' as Tab, label: 'History', icon: History },
        ]
      : []),
    { key: 'categories', label: 'Categories', icon: Tags },
  ]

  return (
    <Layout title="Book Library" subtitle="Lend books and keep track of who has them">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg overflow-x-auto max-w-full">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-md transition-all whitespace-nowrap ${
                  tab === t.key
                    ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                }`}
              >
                <t.icon className="w-4 h-4" />
                {t.label}
                {!!t.count && <span className="text-xs tabular-nums opacity-60">{t.count}</span>}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {campus.canPick && campus.options.length > 0 && (
              <label className="relative inline-flex items-center">
                <MapPin className="absolute left-2.5 w-3.5 h-3.5 text-[#13A89E] pointer-events-none" />
                <select
                  value={campusId}
                  onChange={(e) => campus.setCampusId(e.target.value)}
                  aria-label="Campus"
                  className="h-9 pl-8 pr-7 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-medium text-gray-700 dark:text-gray-200 outline-none focus:border-[#13A89E]"
                >
                  {campus.options.map((b) => (
                    <option key={b._id} value={b._id}>{b.name}</option>
                  ))}
                </select>
              </label>
            )}
            {canAdd && (
              <button type="button" onClick={() => setAdding(true)} className={canLend ? quietButton : primaryButton}>
                <Plus className="w-4 h-4" />
                Add book
              </button>
            )}
            {canLend && (
              <button type="button" onClick={() => setLending(true)} disabled={!summary?.available} className={primaryButton}>
                <ArrowUpRight className="w-4 h-4" />
                Lend a book
              </button>
            )}
          </div>
        </div>

        <StatCards
          stats={[
            {
              label: 'Titles',
              hint: summary ? copies(summary.copies) : undefined,
              value: summary ? summary.titles.toLocaleString() : '–',
              icon: BookCopy,
            },
            { label: 'Out now', value: summary ? summary.out.toLocaleString() : '–', icon: ArrowUpRight },
            {
              label: 'Overdue',
              hint: summary?.dueSoon ? `${summary.dueSoon} due in 3 days` : undefined,
              value: summary ? summary.overdue.toLocaleString() : '–',
              icon: AlertTriangle,
            },
            { label: 'On the website', value: summary ? summary.onWebsite.toLocaleString() : '–', icon: Globe },
          ]}
        />

        {!campusId ? (
          <ListSkeleton />
        ) : tab === 'books' ? (
          <BooksTab
            key={campusId}
            campusId={campusId}
            campusName={campusName}
            categories={categories}
            summary={summary}
            version={version}
            canAdd={canAdd}
            onAdd={() => setAdding(true)}
          />
        ) : tab === 'out' ? (
          <LoansTab key={`out-${campusId}`} campusId={campusId} open summary={summary} version={version} onChanged={refresh} />
        ) : tab === 'history' ? (
          <LoansTab key={`history-${campusId}`} campusId={campusId} summary={summary} version={version} onChanged={refresh} />
        ) : (
          <CategoriesTab campusId={campusId} categories={categories} onChanged={refresh} />
        )}
      </div>

      {adding && (
        <BookSheet
          campusId={campusId}
          categories={categories}
          onClose={() => setAdding(false)}
          onSaved={(book) => {
            setAdding(false)
            refresh()
            navigate(`/library/books/${book._id}`)
          }}
        />
      )}
      {lending && (
        <LendSheet
          campusId={campusId}
          onClose={() => setLending(false)}
          onDone={() => {
            setLending(false)
            refresh()
          }}
        />
      )}
    </Layout>
  )
}

// ─── Books ──────────────────────────────────────────────────

function BooksTab({
  campusId,
  campusName,
  categories,
  summary,
  version,
  canAdd,
  onAdd,
}: {
  campusId: string
  campusName: string
  categories: BookCategory[]
  summary: LibrarySummary | null
  version: number
  canAdd: boolean
  onAdd: () => void
}) {
  const navigate = useNavigate()
  const [show, setShow] = useState<'all' | BookShow>('all')
  const [category, setCategory] = useState('')
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [books, setBooks] = useState<Book[] | null>(null)
  const [total, setTotal] = useState(0)
  const paging = usePaging(total, `${show}|${category}|${search}`)

  useEffect(() => {
    const t = setTimeout(() => setSearch(query.trim()), 300)
    return () => clearTimeout(t)
  }, [query])

  useEffect(() => {
    let cancelled = false
    libraryService
      .books(campusId, { search, category, show: show === 'all' ? undefined : show, page: paging.page, limit: paging.size })
      .then((r) => {
        if (cancelled) return
        setBooks(r.data)
        setTotal(r.total)
      })
      .catch(() => !cancelled && setBooks([]))
    return () => {
      cancelled = true
    }
  }, [campusId, search, category, show, paging.page, paging.size, version])

  const filtered = show !== 'all' || !!category || !!search

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          label="Show"
          value={show}
          onChange={setShow}
          options={[
            { key: 'all', label: 'All', count: summary?.titles },
            { key: 'available', label: 'On the shelf' },
            { key: 'out', label: 'All out' },
            { key: 'website', label: 'On website', count: summary?.onWebsite },
            { key: 'archived', label: 'Archived' },
          ]}
        />
        <SearchBox value={query} onChange={setQuery} placeholder="Search by title, author or ISBN" />
        {categories.length > 0 && (
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Category"
            className="h-9 pl-2.5 pr-7 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-xs text-gray-700 dark:text-gray-200 outline-none focus:border-[#13A89E]"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>
        )}
      </div>

      {books === null ? (
        <ListSkeleton />
      ) : books.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={filtered ? 'No book matches' : 'The shelf is empty'}
          hint={filtered ? 'Try a different filter or search.' : `Add the books ${campusName || 'this campus'} lends out.`}
          action={
            !filtered && canAdd ? (
              <button type="button" onClick={onAdd} className={primaryButton}>
                <Plus className="w-4 h-4" />
                Add book
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-2">
          {books.map((book) => {
            const state = shelfState(book)
            const out = book.totalQuantity - book.availableQuantity
            return (
              <button
                key={book._id}
                type="button"
                onClick={() => navigate(`/library/books/${book._id}`)}
                className={`w-full flex items-center gap-3 p-3 text-left ${card} hover:border-[#13A89E]/30 hover:shadow-sm transition`}
              >
                <Cover book={book} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{book.title}</p>
                    {book.showOnWebsite && (
                      <span title="Shown on the website" className="inline-flex flex-shrink-0 text-[#13A89E]">
                        <Globe className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    {book.author}
                    {book.category ? ` · ${book.category.name}` : ''}
                    {book.location ? ` · ${book.location}` : ''}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white tabular-nums">
                    {book.availableQuantity} <span className="font-normal text-gray-400">of {book.totalQuantity}</span>
                  </p>
                  <p className={`flex items-center justify-end gap-1 text-[11px] font-medium ${state.tone}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${state.dot}`} />
                    {state.label}
                    {out > 0 && book.availableQuantity > 0 && <span className="font-normal text-gray-400"> · {out} out</span>}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-300 dark:text-gray-600 flex-shrink-0" />
              </button>
            )
          })}
          <ListFooter total={total} paging={paging} noun="Books" />
        </div>
      )}
    </div>
  )
}

// ─── Loans: out now, and history ────────────────────────────

function LoansTab({
  campusId,
  open = false,
  summary,
  version,
  onChanged,
}: {
  campusId: string
  open?: boolean
  summary: LibrarySummary | null
  version: number
  onChanged: () => void
}) {
  const navigate = useNavigate()
  const { hasPermission } = useAuth()
  const [status, setStatus] = useState<'all' | LoanStatus>(open ? 'out' : 'all')
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [loans, setLoans] = useState<Loan[] | null>(null)
  const [total, setTotal] = useState(0)
  const [acting, setActing] = useState<{ loan: Loan; mode: 'return' | 'renew' } | null>(null)
  const paging = usePaging(total, `${status}|${search}`)

  const canReturn = hasPermission('library:return-book')
  const canRenew = hasPermission('library:create-borrowing')

  useEffect(() => {
    const t = setTimeout(() => setSearch(query.trim()), 300)
    return () => clearTimeout(t)
  }, [query])

  useEffect(() => {
    let cancelled = false
    libraryService
      .loans(campusId, { status: status === 'all' ? undefined : status, search, page: paging.page, limit: paging.size })
      .then((r) => {
        if (cancelled) return
        setLoans(r.data)
        setTotal(r.total)
      })
      .catch(() => !cancelled && setLoans([]))
    return () => {
      cancelled = true
    }
  }, [campusId, status, search, paging.page, paging.size, version])

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {open ? (
          <Segmented
            label="Show"
            value={status}
            onChange={setStatus}
            options={[
              { key: 'out', label: 'Everything out', count: summary?.out },
              { key: 'overdue', label: 'Overdue', count: summary?.overdue },
            ]}
          />
        ) : (
          <Segmented
            label="Show"
            value={status}
            onChange={setStatus}
            options={[
              { key: 'all', label: 'All' },
              { key: 'returned', label: 'Returned' },
              { key: 'lost', label: 'Lost' },
            ]}
          />
        )}
        <SearchBox value={query} onChange={setQuery} placeholder="Search by book or member" />
      </div>

      {loans === null ? (
        <ListSkeleton rows={3} />
      ) : loans.length === 0 ? (
        <EmptyState
          icon={open ? ArrowUpRight : History}
          title={search ? 'No loan matches' : status === 'overdue' ? 'Nothing is overdue' : open ? 'Every book is on the shelf' : 'No loans yet'}
          hint={open ? 'Books that members have borrowed show here until they come back.' : 'Every loan is kept here, returned or not.'}
        />
      ) : (
        <div className="space-y-2">
          {loans.map((l) => (
            <LoanRow
              key={l._id}
              loan={l}
              onOpenBook={l.book ? () => navigate(`/library/books/${l.book!._id}`) : undefined}
              onReturn={canReturn ? () => setActing({ loan: l, mode: 'return' }) : undefined}
              onRenew={canRenew ? () => setActing({ loan: l, mode: 'renew' }) : undefined}
            />
          ))}
          <ListFooter total={total} paging={paging} noun="Loans" />
        </div>
      )}

      {acting && (
        <LoanSheet
          loan={acting.loan}
          mode={acting.mode}
          onClose={() => setActing(null)}
          onDone={() => {
            setActing(null)
            onChanged()
          }}
        />
      )}
    </div>
  )
}

// ─── Categories ─────────────────────────────────────────────

const COLORS = ['#13A89E', '#2563EB', '#7C3AED', '#DB2777', '#EA580C', '#CA8A04', '#16A34A', '#64748B']

function CategoriesTab({
  campusId,
  categories,
  onChanged,
}: {
  campusId: string
  categories: BookCategory[]
  onChanged: () => void
}) {
  const { hasPermission } = useAuth()
  const [editing, setEditing] = useState<BookCategory | 'new' | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [color, setColor] = useState(COLORS[0])
  const [saving, setSaving] = useState(false)

  const open = (c: BookCategory | 'new') => {
    setEditing(c)
    setName(c === 'new' ? '' : c.name)
    setDescription(c === 'new' ? '' : c.description || '')
    setColor(c === 'new' ? COLORS[categories.length % COLORS.length] : c.color)
  }

  const save = async () => {
    if (!name.trim() || saving || !editing) return
    setSaving(true)
    try {
      const body = { name: name.trim(), description: description.trim(), color }
      if (editing === 'new') await libraryService.createCategory(campusId, body)
      else await libraryService.updateCategory(editing._id, body)
      showToast.success(editing === 'new' ? 'Category added' : 'Category updated')
      setEditing(null)
      onChanged()
    } catch (err) {
      showToast.error(errorOf(err, 'Could not save the category'))
    } finally {
      setSaving(false)
    }
  }

  const remove = async (c: BookCategory) => {
    if (!window.confirm(`Delete the category "${c.name}"?`)) return
    try {
      await libraryService.removeCategory(c._id)
      showToast.success('Category deleted')
      onChanged()
    } catch (err) {
      showToast.error(errorOf(err, 'Could not delete the category'))
    }
  }

  return (
    <div className="space-y-3">
      {hasPermission('library:create-category') && (
        <div className="flex justify-end">
          <button type="button" onClick={() => open('new')} className={quietButton}>
            <Plus className="w-3.5 h-3.5" />
            New category
          </button>
        </div>
      )}
      {categories.length === 0 ? (
        <EmptyState icon={Tags} title="No categories yet" hint="Group books so they are easier to find, e.g. Faith, Leadership, Marriage." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {categories.map((c) => (
            <div key={c._id} className={`flex items-center gap-3 p-3.5 ${card}`}>
              <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${c.color}1F` }}>
                <Tags className="w-5 h-5" style={{ color: c.color }} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{c.name}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                  {c.bookCount || 0} {c.bookCount === 1 ? 'book' : 'books'}
                  {c.description ? ` · ${c.description}` : ''}
                </p>
              </div>
              {hasPermission('library:update-category') && (
                <button type="button" onClick={() => open(c)} aria-label={`Edit ${c.name}`} className="p-1.5 rounded-lg text-gray-400 hover:text-[#13A89E] hover:bg-[#E7F4F2]">
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              )}
              {hasPermission('library:delete-category') && (
                <button type="button" onClick={() => remove(c)} aria-label={`Delete ${c.name}`} className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {editing && (
        <Sheet
          title={editing === 'new' ? 'New category' : `Edit ${editing.name}`}
          onClose={() => setEditing(null)}
          onSubmit={save}
          footer={
            <>
              <button type="button" onClick={() => setEditing(null)} className={quietButton}>Cancel</button>
              <button type="submit" disabled={!name.trim() || saving} className={primaryButton}>
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save
              </button>
            </>
          }
        >
          <div>
            <label htmlFor="cat-name" className={fieldLabel}>Name</label>
            <input id="cat-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className={field} />
          </div>
          <div>
            <label htmlFor="cat-desc" className={fieldLabel}>Description <span className="font-normal text-gray-400">(optional)</span></label>
            <input id="cat-desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={200} className={field} />
          </div>
          <div>
            <span className={fieldLabel}>Colour</span>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={`Colour ${c}`}
                  aria-pressed={color === c}
                  className={`w-7 h-7 rounded-full transition ${color === c ? 'ring-2 ring-offset-2 ring-gray-400 dark:ring-offset-gray-800' : ''}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        </Sheet>
      )}
    </div>
  )
}
