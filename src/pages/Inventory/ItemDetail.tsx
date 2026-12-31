import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  AlarmClock,
  Archive,
  ArchiveRestore,
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  ClipboardCheck,
  Pencil,
  ShieldCheck,
  Trash2,
  Undo2,
} from 'lucide-react'
import Layout from '@/components/Layout'
import { card, Chip, EmptyState, ListSkeleton, iconButton, naira, primaryButton, quietButton } from '@/components/ui/Kit'
import { ListFooter, usePaging } from '@/components/ui/Listing'
import { useAuth } from '@/contexts/AuthContext-unified'
import {
  inventoryService,
  checkDue,
  CONDITIONS,
  plural,
  type InventoryCategory,
  type InventoryItem,
  type InventoryMovement,
  type StockMove,
} from '@/services/inventory'
import { showToast } from '@/utils/toast'
import CheckSheet from './CheckSheet'
import ItemSheet from './ItemSheet'
import MovementSheet from './MovementSheet'
import { day, ItemTile, MovementRow, stockState } from './parts'

export default function ItemDetail() {
  const { id = '' } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { hasPermission } = useAuth()

  const [item, setItem] = useState<InventoryItem | null>(null)
  const [missing, setMissing] = useState(false)
  const [categories, setCategories] = useState<InventoryCategory[]>([])
  const [rows, setRows] = useState<InventoryMovement[] | null>(null)
  const [total, setTotal] = useState(0)
  const [version, setVersion] = useState(0)
  const [moving, setMoving] = useState<StockMove | null>(null)
  const [editing, setEditing] = useState(false)
  const [checking, setChecking] = useState<'remind' | 'done' | null>(null)
  const paging = usePaging(total, id)

  const canMove = hasPermission('inventory:record-movement')
  const canCount = canMove && hasPermission('inventory:adjust-stock')
  const canEdit = hasPermission('inventory:update-item')
  const canDelete = hasPermission('inventory:delete-item')
  const canSeeHistory = hasPermission('inventory:view-movements')

  const load = useCallback(() => {
    inventoryService
      .item(id)
      .then((i) => {
        setItem(i)
        inventoryService.categories(i.branch).then(setCategories).catch(() => {})
      })
      .catch(() => setMissing(true))
  }, [id])

  useEffect(load, [load, version])

  useEffect(() => {
    if (!item || !canSeeHistory) return
    let cancelled = false
    inventoryService
      .movements(item.branch, { item: item._id, page: paging.page, limit: paging.size })
      .then((r) => {
        if (cancelled) return
        setRows(r.data)
        setTotal(r.total)
      })
      .catch(() => !cancelled && setRows([]))
    return () => {
      cancelled = true
    }
  }, [item, canSeeHistory, paging.page, paging.size])

  const back = () => navigate('/inventory')

  if (missing) {
    return (
      <Layout title="Equipment & Stock">
        <EmptyState
          icon={Archive}
          title="Item not found"
          hint="It may have been deleted, or it belongs to another campus."
          action={<button type="button" onClick={back} className={quietButton}>Back to items</button>}
        />
      </Layout>
    )
  }
  if (!item) {
    return (
      <Layout title="Equipment & Stock">
        <ListSkeleton rows={3} />
      </Layout>
    )
  }

  const archived = item.status === 'archived'
  const state = stockState(item)
  const owned = item.quantity + item.issuedQuantity

  const remove = async () => {
    if (!window.confirm(`Remove "${item.name}"? An item with history is archived, not deleted.`)) return
    try {
      const { archived: kept } = await inventoryService.removeItem(item._id)
      showToast.success(kept ? 'Item archived' : 'Item deleted')
      if (kept) setVersion((v) => v + 1)
      else back()
    } catch (err: any) {
      showToast.error(err?.response?.data?.message || 'Could not remove the item')
    }
  }

  const restore = async () => {
    try {
      await inventoryService.updateItem(item._id, { status: 'active' })
      showToast.success('Item restored')
      setVersion((v) => v + 1)
    } catch (err: any) {
      showToast.error(err?.response?.data?.message || 'Could not restore the item')
    }
  }

  const facts: [string, string | undefined | null][] = [
    ['Cost each', naira(item.unitCost)],
    ['Total value', naira(owned * item.unitCost)],
    ['Warn at', item.reorderLevel > 0 ? plural(item.reorderLevel, item.unit) : 'Off'],
    ['Kept at', item.location],
    ['Supplier', item.supplier],
    ['Looked after by', item.assignedGroup?.name],
    ...(item.kind === 'asset'
      ? ([
          ['Condition', CONDITIONS[item.condition] || item.condition],
          ['Serial number', item.serialNumber],
        ] as [string, string | undefined][])
      : ([['Expires', item.expiryDate ? day(item.expiryDate) : undefined]] as [string, string | undefined][])),
    ['Last counted', item.lastCountedAt ? day(item.lastCountedAt) : 'Never'],
    ['Last checked', item.lastCheckedAt ? day(item.lastCheckedAt) : 'Never'],
    ['Added', day(item.createdAt)],
  ]

  const reminder = item.checkReminder
  const due = checkDue(item)
  const remindee = reminder && typeof reminder.user === 'object' && reminder.user ? `${reminder.user.firstName} ${reminder.user.lastName}` : null

  const cancelReminder = async () => {
    try {
      await inventoryService.clearCheckReminder(item._id)
      showToast.success('Reminder removed')
      setVersion((v) => v + 1)
    } catch (err: any) {
      showToast.error(err?.response?.data?.message || 'Could not remove the reminder')
    }
  }

  const action = (type: StockMove, label: string, Icon: typeof Undo2, primary = false, disabled = false) => (
    <button type="button" onClick={() => setMoving(type)} disabled={disabled} className={primary ? primaryButton : quietButton}>
      <Icon className="w-3.5 h-3.5" />
      {label}
    </button>
  )

  return (
    <Layout title={item.name} subtitle={`${item.code} · ${item.kind === 'asset' ? 'Equipment' : 'Supplies'}`}>
      <div className="space-y-4">
        <div className={`p-4 ${card}`}>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={back}
              aria-label="Back to items"
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-[#13A89E]/40 hover:text-[#13A89E] transition flex-shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <ItemTile item={item} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{item.name}</p>
                {archived && <Chip>Archived</Chip>}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                {item.code}
                {item.category ? ` · ${item.category.name}` : ''}
              </p>
            </div>
            <div className="flex items-center gap-1 ml-auto">
              {canEdit && !archived && (
                <button type="button" onClick={() => setEditing(true)} className={quietButton}>
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
              )}
              {canEdit && archived && (
                <button type="button" onClick={restore} className={quietButton}>
                  <ArchiveRestore className="w-3.5 h-3.5" />
                  Restore
                </button>
              )}
              {canDelete && !archived && (
                <button type="button" onClick={remove} aria-label="Remove item" className={`${iconButton} hover:text-red-500 hover:border-red-200`}>
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-[#F3FAF9] dark:bg-gray-700/40">
              <p className="text-xs text-gray-500 dark:text-gray-400">On hand</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-white tabular-nums leading-tight">{item.quantity.toLocaleString()}</p>
              <p className={`flex items-center gap-1 text-[11px] font-medium ${state.tone}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${state.dot}`} />
                {state.label}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/40">
              <p className="text-xs text-gray-500 dark:text-gray-400">Out on loan</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-white tabular-nums leading-tight">{item.issuedQuantity.toLocaleString()}</p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">{item.issuedQuantity > 0 ? 'Expected back' : 'Nothing out'}</p>
            </div>
            <div className="col-span-2 sm:col-span-1 p-3 rounded-xl bg-gray-50 dark:bg-gray-700/40">
              <p className="text-xs text-gray-500 dark:text-gray-400">Owned in total</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-white tabular-nums leading-tight">{owned.toLocaleString()}</p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">{item.unit}s · worth {naira(owned * item.unitCost)}</p>
            </div>
          </div>

          {canMove && !archived && (
            <div className="mt-4 flex flex-wrap gap-2">
              {action('receive', 'Receive', ArrowDownLeft, true)}
              {action('issue', 'Issue out', ArrowUpRight, false, item.quantity <= 0)}
              {action('return', 'Return', Undo2, false, item.issuedQuantity <= 0)}
              {canCount && action('adjust', 'Stock count', ClipboardCheck)}
              {action('write_off', 'Write off', Trash2, false, owned <= 0)}
            </div>
          )}

          {!archived && (
            <div
              className={`mt-4 flex flex-wrap items-center gap-3 p-3 rounded-xl border ${
                due
                  ? 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/10'
                  : 'border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/40'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  due ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-600' : 'bg-white dark:bg-gray-800 text-gray-400'
                }`}
              >
                <AlarmClock className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {!reminder ? 'No check reminder' : due ? (day(reminder.date) === day(new Date().toISOString()) ? 'Check due today' : `Check due since ${day(reminder.date)}`) : `Check on ${day(reminder.date)}`}
                </p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                  {!reminder
                    ? `Pick a day to be reminded to look this ${item.kind === 'asset' ? 'equipment' : 'item'} over.`
                    : [remindee ? `Reminds ${remindee}` : null, reminder.note].filter(Boolean).join(' · ') || 'Shows in your notifications on the day.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {reminder && (
                  <button type="button" onClick={cancelReminder} className={`${quietButton} hover:text-red-500 hover:border-red-200`}>
                    Remove
                  </button>
                )}
                <button type="button" onClick={() => setChecking('remind')} className={quietButton}>
                  <AlarmClock className="w-3.5 h-3.5" />
                  {reminder ? 'Change day' : 'Remind me'}
                </button>
                <button type="button" onClick={() => setChecking('done')} className={due ? primaryButton : quietButton}>
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Mark checked
                </button>
              </div>
            </div>
          )}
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
            {item.notes && <p className="mt-3 text-xs text-gray-600 dark:text-gray-300 whitespace-pre-line">{item.notes}</p>}
          </section>

          <section className="lg:col-span-2 space-y-2 min-w-0">
            <h3 className="px-1 text-sm font-semibold text-gray-900 dark:text-white">History</h3>
            {!canSeeHistory ? (
              <EmptyState icon={ClipboardCheck} title="History is hidden" hint="Your role cannot view stock movements." />
            ) : rows === null ? (
              <ListSkeleton rows={3} />
            ) : rows.length === 0 ? (
              <EmptyState icon={ClipboardCheck} title="No stock changes yet" hint="Receive stock to get started." />
            ) : (
              <>
                {rows.map((r) => (
                  <MovementRow key={r._id} m={r} />
                ))}
                <ListFooter total={total} paging={paging} noun="Changes" />
              </>
            )}
          </section>
        </div>
      </div>

      {moving && (
        <MovementSheet
          item={item}
          type={moving}
          onClose={() => setMoving(null)}
          onDone={() => {
            setMoving(null)
            paging.setPage(1)
            setVersion((v) => v + 1)
          }}
        />
      )}
      {checking && (
        <CheckSheet
          item={item}
          mode={checking}
          onClose={() => setChecking(null)}
          onDone={() => {
            setChecking(null)
            paging.setPage(1)
            setVersion((v) => v + 1)
          }}
        />
      )}
      {editing && (
        <ItemSheet
          campusId={item.branch}
          categories={categories}
          item={item}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false)
            setVersion((v) => v + 1)
          }}
        />
      )}
    </Layout>
  )
}
