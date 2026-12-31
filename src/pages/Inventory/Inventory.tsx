import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlarmClock,
  AlertTriangle,
  ArrowUpRight,
  Banknote,
  Boxes,
  ChevronRight,
  Download,
  History,
  Loader2,
  MapPin,
  Package,
  Pencil,
  Plus,
  Tags,
  Trash2,
  Undo2,
} from 'lucide-react'
import Layout from '@/components/Layout'
import {
  card,
  Chip,
  EmptyState,
  field,
  fieldLabel,
  ListSkeleton,
  naira,
  primaryButton,
  quietButton,
  Sheet,
  StatCards,
} from '@/components/ui/Kit'
import { ListFooter, SearchBox, Segmented, usePaging } from '@/components/ui/Listing'
import { useAuth } from '@/contexts/AuthContext-unified'
import { useCampus } from '@/hooks/useCampus'
import {
  inventoryService,
  holderOf,
  MOVEMENT_LABELS,
  checkDue,
  plural,
  type InventoryCategory,
  type InventoryItem,
  type InventoryMovement,
  type InventorySummary,
  type MovementType,
  type StockFilter,
} from '@/services/inventory'
import { showToast } from '@/utils/toast'
import ItemSheet from './ItemSheet'
import MovementSheet from './MovementSheet'
import { day, ItemTile, MovementRow, stockState } from './parts'

type Tab = 'items' | 'loans' | 'activity' | 'categories'
type Stock = 'all' | StockFilter
const TABS: Tab[] = ['items', 'loans', 'activity', 'categories']

const errorOf = (err: any, fallback: string) => {
  const msg = err?.response?.data?.message
  return Array.isArray(msg) ? msg[0] : msg || fallback
}

export default function Inventory() {
  const campus = useCampus()
  const { campusId, campusName } = campus
  const { hasPermission } = useAuth()
  const [params, setParams] = useSearchParams()
  const tab = (TABS.includes(params.get('tab') as Tab) ? params.get('tab') : 'items') as Tab
  const setTab = (t: Tab) => setParams(t === 'items' ? {} : { tab: t }, { replace: true })

  const [summary, setSummary] = useState<InventorySummary | null>(null)
  const [categories, setCategories] = useState<InventoryCategory[]>([])
  const [version, setVersion] = useState(0)
  const [adding, setAdding] = useState(false)
  const navigate = useNavigate()

  const canAdd = hasPermission('inventory:create-item')
  const canMove = hasPermission('inventory:record-movement')
  const canSeeActivity = hasPermission('inventory:view-movements')

  const refresh = useCallback(() => setVersion((v) => v + 1), [])

  useEffect(() => {
    if (!campusId) return
    let cancelled = false
    inventoryService.summary(campusId).then((s) => !cancelled && setSummary(s)).catch(() => {})
    inventoryService.categories(campusId).then((c) => !cancelled && setCategories(c)).catch(() => {})
    return () => {
      cancelled = true
    }
  }, [campusId, version])

  useEffect(() => setSummary(null), [campusId])

  const tabs: { key: Tab; label: string; icon: typeof Package; count?: number }[] = [
    { key: 'items', label: 'Items', icon: Package },
    ...(canSeeActivity
      ? [
          { key: 'loans' as Tab, label: 'On loan', icon: ArrowUpRight, count: summary?.openLoans },
          { key: 'activity' as Tab, label: 'Activity', icon: History },
        ]
      : []),
    { key: 'categories', label: 'Categories', icon: Tags },
  ]

  return (
    <Layout title="Equipment & Stock" subtitle="What the church keeps, uses and lends out">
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
          <div className="flex items-center gap-2">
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
              <button type="button" onClick={() => setAdding(true)} className={primaryButton}>
                <Plus className="w-4 h-4" />
                Add item
              </button>
            )}
          </div>
        </div>

        <StatCards
          stats={[
            { label: 'Items tracked', value: summary ? summary.items.toLocaleString() : '–', icon: Boxes },
            { label: 'Total value', value: summary ? naira(summary.value) : '–', icon: Banknote },
            { label: 'Low or out of stock', value: summary ? (summary.low + summary.out).toLocaleString() : '–', icon: AlertTriangle },
            {
              label: 'Out on loan',
              hint: summary?.overdueLoans ? `${summary.overdueLoans} overdue` : undefined,
              value: summary ? summary.unitsOnLoan.toLocaleString() : '–',
              icon: ArrowUpRight,
            },
          ]}
        />

        {!campusId ? (
          <ListSkeleton />
        ) : tab === 'items' ? (
          <ItemsTab
            key={campusId}
            campusId={campusId}
            campusName={campusName}
            categories={categories}
            summary={summary}
            version={version}
            canAdd={canAdd}
            onAdd={() => setAdding(true)}
          />
        ) : tab === 'loans' ? (
          <LoansTab key={campusId} campusId={campusId} version={version} canMove={canMove} onChanged={refresh} />
        ) : tab === 'activity' ? (
          <ActivityTab key={campusId} campusId={campusId} version={version} summary={summary} />
        ) : (
          <CategoriesTab campusId={campusId} categories={categories} summary={summary} onChanged={refresh} />
        )}
      </div>

      {adding && (
        <ItemSheet
          campusId={campusId}
          categories={categories}
          onClose={() => setAdding(false)}
          onSaved={(item) => {
            setAdding(false)
            refresh()
            navigate(`/inventory/items/${item._id}`)
          }}
        />
      )}
    </Layout>
  )
}

// ─── Items ──────────────────────────────────────────────────

function ItemsTab({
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
  categories: InventoryCategory[]
  summary: InventorySummary | null
  version: number
  canAdd: boolean
  onAdd: () => void
}) {
  const navigate = useNavigate()
  const { hasPermission } = useAuth()
  const [stock, setStock] = useState<Stock>('all')
  const [category, setCategory] = useState('')
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [items, setItems] = useState<InventoryItem[] | null>(null)
  const [total, setTotal] = useState(0)
  const [exporting, setExporting] = useState(false)
  const paging = usePaging(total, `${stock}|${category}|${search}`)

  useEffect(() => {
    const t = setTimeout(() => setSearch(query.trim()), 300)
    return () => clearTimeout(t)
  }, [query])

  useEffect(() => {
    let cancelled = false
    inventoryService
      .items(campusId, {
        search,
        category,
        stock: stock === 'all' ? undefined : stock,
        page: paging.page,
        limit: paging.size,
      })
      .then((r) => {
        if (cancelled) return
        setItems(r.data)
        setTotal(r.total)
      })
      .catch(() => !cancelled && setItems([]))
    return () => {
      cancelled = true
    }
  }, [campusId, search, category, stock, paging.page, paging.size, version])

  const exportCsv = async () => {
    setExporting(true)
    try {
      const rows = await inventoryService.exportItems(campusId)
      const cell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
      const lines = [
        ['Code', 'Name', 'Type', 'Category', 'On hand', 'Out on loan', 'Unit', 'Cost each (NGN)', 'Value (NGN)', 'Warn at', 'Kept at', 'Supplier', 'Expires'],
        ...rows.map((i) => [
          i.code,
          i.name,
          i.kind === 'asset' ? 'Equipment' : 'Supplies',
          i.category?.name || '',
          i.quantity,
          i.issuedQuantity,
          i.unit,
          i.unitCost,
          Math.round((i.quantity + i.issuedQuantity) * i.unitCost),
          i.reorderLevel || '',
          i.location || '',
          i.supplier || '',
          i.expiryDate ? i.expiryDate.split('T')[0] : '',
        ]),
      ].map((r) => r.map(cell).join(','))
      const url = URL.createObjectURL(new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `stock-${(campusName || 'campus').toLowerCase().replace(/\s+/g, '-')}-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      showToast.error(errorOf(err, 'Could not export the list'))
    } finally {
      setExporting(false)
    }
  }

  const filtered = stock !== 'all' || !!category || !!search

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          label="Stock level"
          value={stock}
          onChange={setStock}
          options={[
            { key: 'all', label: 'All', count: summary?.items },
            { key: 'low', label: 'Low', count: summary?.low },
            { key: 'out', label: 'Out', count: summary?.out },
            { key: 'expiring', label: 'Expiring', count: summary?.expiring },
            { key: 'check', label: 'To check', count: summary?.checksDue },
          ]}
        />
        <SearchBox value={query} onChange={setQuery} placeholder="Search by name, code or location" />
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
        {hasPermission('inventory:export') && (
          <button type="button" onClick={exportCsv} disabled={exporting || !summary?.items} className={quietButton}>
            {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">Export</span>
          </button>
        )}
      </div>

      {items === null ? (
        <ListSkeleton />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Package}
          title={filtered ? 'No item matches' : 'Nothing tracked yet'}
          hint={
            filtered
              ? 'Try a different filter or search.'
              : `Add the supplies and equipment ${campusName || 'this campus'} keeps, and every change will be logged.`
          }
          action={
            !filtered && canAdd ? (
              <button type="button" onClick={onAdd} className={primaryButton}>
                <Plus className="w-4 h-4" />
                Add item
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-2">
          {items.map((item) => {
            const state = stockState(item)
            return (
              <button
                key={item._id}
                type="button"
                onClick={() => navigate(`/inventory/items/${item._id}`)}
                className={`w-full flex items-center gap-3 p-3.5 text-left ${card} hover:border-[#13A89E]/30 hover:shadow-sm transition`}
              >
                <ItemTile item={item} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{item.name}</p>
                    <span className="hidden sm:inline-flex"><Chip>{item.kind === 'asset' ? 'Equipment' : 'Supplies'}</Chip></span>
                    {item.checkReminder && (
                      <span
                        title={`Check ${checkDue(item) ? 'due since' : 'on'} ${day(item.checkReminder.date)}`}
                        className={`inline-flex items-center gap-1 h-[18px] px-1.5 rounded text-[10px] font-semibold flex-shrink-0 ${
                          checkDue(item)
                            ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400'
                            : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300'
                        }`}
                      >
                        <AlarmClock className="w-3 h-3" />
                        {checkDue(item) ? 'Check due' : day(item.checkReminder.date).replace(/ \d{4}$/, '')}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    {item.code}
                    {item.category ? ` · ${item.category.name}` : ''}
                    {item.location ? ` · ${item.location}` : ''}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white tabular-nums">{plural(item.quantity, item.unit)}</p>
                  <p className={`flex items-center justify-end gap-1 text-[11px] font-medium ${state.tone}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${state.dot}`} />
                    {state.label}
                    {item.issuedQuantity > 0 && item.quantity > 0 && (
                      <span className="font-normal text-gray-400"> · {item.issuedQuantity} out</span>
                    )}
                  </p>
                </div>
                <p className="hidden md:block w-24 text-right text-xs text-gray-500 dark:text-gray-400 tabular-nums flex-shrink-0">
                  {naira((item.quantity + item.issuedQuantity) * item.unitCost)}
                </p>
                <ChevronRight className="w-4 h-4 text-gray-300 dark:text-gray-600 flex-shrink-0" />
              </button>
            )
          })}
          <ListFooter total={total} paging={paging} noun="Items" />
        </div>
      )}
    </div>
  )
}

// ─── On loan ────────────────────────────────────────────────

function LoansTab({
  campusId,
  version,
  canMove,
  onChanged,
}: {
  campusId: string
  version: number
  canMove: boolean
  onChanged: () => void
}) {
  const navigate = useNavigate()
  const [only, setOnly] = useState<'all' | 'overdue'>('all')
  const [loans, setLoans] = useState<InventoryMovement[] | null>(null)
  const [total, setTotal] = useState(0)
  const [returning, setReturning] = useState<{ loan: InventoryMovement; item: InventoryItem } | null>(null)
  const [opening, setOpening] = useState<string | null>(null)
  const paging = usePaging(total, only)

  useEffect(() => {
    let cancelled = false
    inventoryService
      .loans(campusId, { only: only === 'overdue' ? 'overdue' : undefined, page: paging.page, limit: paging.size })
      .then((r) => {
        if (cancelled) return
        setLoans(r.data)
        setTotal(r.total)
      })
      .catch(() => !cancelled && setLoans([]))
    return () => {
      cancelled = true
    }
  }, [campusId, only, paging.page, paging.size, version])

  const startReturn = async (loan: InventoryMovement) => {
    if (!loan.item) return
    setOpening(loan._id)
    try {
      setReturning({ loan, item: await inventoryService.item(loan.item._id) })
    } catch (err) {
      showToast.error(errorOf(err, 'Could not open that item'))
    } finally {
      setOpening(null)
    }
  }

  return (
    <div className="space-y-3">
      <Segmented
        label="Show"
        value={only}
        onChange={setOnly}
        options={[
          { key: 'all', label: 'Everything out' },
          { key: 'overdue', label: 'Overdue' },
        ]}
      />
      {loans === null ? (
        <ListSkeleton rows={3} />
      ) : loans.length === 0 ? (
        <EmptyState
          icon={Undo2}
          title={only === 'overdue' ? 'Nothing is overdue' : 'Nothing is out on loan'}
          hint="Equipment issued to a person or team shows here until it comes back."
        />
      ) : (
        <div className="space-y-2">
          {loans.map((l) => {
            const out = l.quantity - l.returnedQuantity
            const overdue = !!l.dueDate && new Date(l.dueDate).getTime() < Date.now()
            return (
              <div key={l._id} className={`flex items-center gap-3 p-3.5 ${card}`}>
                <ItemTile item={{ name: l.item?.name || '?', category: null }} />
                <button
                  type="button"
                  onClick={() => l.item && navigate(`/inventory/items/${l.item._id}`)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="text-sm font-semibold text-gray-900 dark:text-white truncate hover:text-[#13A89E]">
                    {plural(out, l.item?.unit || 'piece')} · {l.item?.name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    With {holderOf(l)} since {day(l.date)}
                    {l.returnedQuantity > 0 ? ` · ${l.returnedQuantity} of ${l.quantity} back` : ''}
                  </p>
                </button>
                <p
                  className={`hidden sm:block text-xs flex-shrink-0 ${
                    overdue ? 'font-semibold text-red-600 dark:text-red-400' : 'text-gray-500 dark:text-gray-400'
                  }`}
                >
                  {l.dueDate ? `${overdue ? 'Was due' : 'Due'} ${day(l.dueDate)}` : 'No due date'}
                </p>
                {canMove && (
                  <button type="button" onClick={() => startReturn(l)} disabled={opening === l._id} className={`${quietButton} h-8`}>
                    {opening === l._id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Undo2 className="w-3.5 h-3.5" />}
                    Return
                  </button>
                )}
              </div>
            )
          })}
          <ListFooter total={total} paging={paging} noun="Loans" />
        </div>
      )}

      {returning && (
        <MovementSheet
          item={returning.item}
          type="return"
          loan={returning.loan}
          onClose={() => setReturning(null)}
          onDone={() => {
            setReturning(null)
            onChanged()
          }}
        />
      )}
    </div>
  )
}

// ─── Activity ───────────────────────────────────────────────

function ActivityTab({ campusId, version, summary }: { campusId: string; version: number; summary: InventorySummary | null }) {
  const [type, setType] = useState<'all' | MovementType>('all')
  const [rows, setRows] = useState<InventoryMovement[] | null>(null)
  const [total, setTotal] = useState(0)
  const paging = usePaging(total, type)

  useEffect(() => {
    let cancelled = false
    inventoryService
      .movements(campusId, { type: type === 'all' ? undefined : type, page: paging.page, limit: paging.size })
      .then((r) => {
        if (cancelled) return
        setRows(r.data)
        setTotal(r.total)
      })
      .catch(() => !cancelled && setRows([]))
    return () => {
      cancelled = true
    }
  }, [campusId, type, paging.page, paging.size, version])

  const m = summary?.last30Days
  return (
    <div className="space-y-3">
      {m && (
        <div className={`flex flex-wrap gap-x-6 gap-y-1 px-4 py-3 text-xs text-gray-500 dark:text-gray-400 ${card}`}>
          <span className="font-semibold text-gray-900 dark:text-white">Last 30 days</span>
          <span>Received <b className="text-gray-900 dark:text-white tabular-nums">{m.received.toLocaleString()}</b> ({naira(m.spent)})</span>
          <span>Issued <b className="text-gray-900 dark:text-white tabular-nums">{m.issued.toLocaleString()}</b></span>
          <span>Returned <b className="text-gray-900 dark:text-white tabular-nums">{m.returned.toLocaleString()}</b></span>
          <span>Written off <b className="text-gray-900 dark:text-white tabular-nums">{m.writtenOff.toLocaleString()}</b> ({naira(m.writtenOffValue)})</span>
        </div>
      )}
      <Segmented
        label="Kind of change"
        value={type}
        onChange={setType}
        options={[{ key: 'all' as const, label: 'All' }, ...(Object.keys(MOVEMENT_LABELS) as MovementType[]).map((k) => ({ key: k, label: MOVEMENT_LABELS[k] }))]}
      />
      {rows === null ? (
        <ListSkeleton />
      ) : rows.length === 0 ? (
        <EmptyState icon={History} title="No stock changes yet" hint="Every receive, issue, return, count and write-off is listed here." />
      ) : (
        <div className="space-y-2">
          {rows.map((r) => (
            <MovementRow key={r._id} m={r} showItem />
          ))}
          <ListFooter total={total} paging={paging} noun="Changes" />
        </div>
      )}
    </div>
  )
}

// ─── Categories ─────────────────────────────────────────────

const COLORS = ['#13A89E', '#2563EB', '#7C3AED', '#DB2777', '#EA580C', '#CA8A04', '#16A34A', '#64748B']

function CategoriesTab({
  campusId,
  categories,
  summary,
  onChanged,
}: {
  campusId: string
  categories: InventoryCategory[]
  summary: InventorySummary | null
  onChanged: () => void
}) {
  const { hasPermission } = useAuth()
  const [editing, setEditing] = useState<InventoryCategory | 'new' | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [color, setColor] = useState(COLORS[0])
  const [saving, setSaving] = useState(false)

  const open = (c: InventoryCategory | 'new') => {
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
      if (editing === 'new') await inventoryService.createCategory(campusId, body)
      else await inventoryService.updateCategory(editing._id, body)
      showToast.success(editing === 'new' ? 'Category added' : 'Category updated')
      setEditing(null)
      onChanged()
    } catch (err) {
      showToast.error(errorOf(err, 'Could not save the category'))
    } finally {
      setSaving(false)
    }
  }

  const remove = async (c: InventoryCategory) => {
    if (!window.confirm(`Delete the category "${c.name}"?`)) return
    try {
      await inventoryService.removeCategory(c._id)
      showToast.success('Category deleted')
      onChanged()
    } catch (err) {
      showToast.error(errorOf(err, 'Could not delete the category'))
    }
  }

  const valueOf = (id: string) => summary?.byCategory.find((b) => b._id === id)?.value || 0
  const canCreate = hasPermission('inventory:create-category')

  return (
    <div className="space-y-3">
      {canCreate && (
        <div className="flex justify-end">
          <button type="button" onClick={() => open('new')} className={quietButton}>
            <Plus className="w-3.5 h-3.5" />
            New category
          </button>
        </div>
      )}
      {categories.length === 0 ? (
        <EmptyState icon={Tags} title="No categories yet" hint="Group items so they are easier to find, e.g. Sound, Communion, Cleaning." />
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
                  {c.itemCount || 0} {c.itemCount === 1 ? 'item' : 'items'} · {naira(valueOf(c._id))}
                </p>
              </div>
              {hasPermission('inventory:update-category') && (
                <button type="button" onClick={() => open(c)} aria-label={`Edit ${c.name}`} className="p-1.5 rounded-lg text-gray-400 hover:text-[#13A89E] hover:bg-[#E7F4F2]">
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              )}
              {hasPermission('inventory:delete-category') && (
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
