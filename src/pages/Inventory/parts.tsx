import { ArrowDownLeft, ArrowUpRight, ClipboardCheck, ShieldCheck, Trash2, Undo2, type LucideIcon } from 'lucide-react'
import { card, Chip } from '@/components/ui/Kit'
import {
  CONDITIONS,
  holderOf,
  MOVEMENT_LABELS,
  plural,
  WRITE_OFF_REASONS,
  type InventoryItem,
  type InventoryMovement,
  type MovementType,
} from '@/services/inventory'

export const day = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

/** Where an item stands: fine, low, out, or all lent out. */
export function stockState(item: InventoryItem) {
  if (item.quantity <= 0 && item.issuedQuantity > 0) return { label: 'All out on loan', tone: 'text-sky-600 dark:text-sky-400', dot: 'bg-sky-500' }
  if (item.quantity <= 0) return { label: 'Out of stock', tone: 'text-red-600 dark:text-red-400', dot: 'bg-red-500' }
  if (item.reorderLevel > 0 && item.quantity <= item.reorderLevel) return { label: 'Low', tone: 'text-amber-600 dark:text-amber-400', dot: 'bg-amber-500' }
  return { label: 'In stock', tone: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500' }
}

/** A tile with the item's initials in its category colour. */
export function ItemTile({ item }: { item: Pick<InventoryItem, 'name' | 'category'> }) {
  const color = item.category?.color || '#13A89E'
  const letters = item.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  return (
    <div
      className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 text-sm font-bold"
      style={{ backgroundColor: `${color}1F`, color }}
    >
      {letters}
    </div>
  )
}

const MOVEMENT_ICON: Record<MovementType, { icon: LucideIcon; tone: string }> = {
  receive: { icon: ArrowDownLeft, tone: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600' },
  return: { icon: Undo2, tone: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600' },
  issue: { icon: ArrowUpRight, tone: 'bg-sky-50 dark:bg-sky-900/20 text-sky-600' },
  adjust: { icon: ClipboardCheck, tone: 'bg-gray-100 dark:bg-gray-700 text-gray-500' },
  write_off: { icon: Trash2, tone: 'bg-red-50 dark:bg-red-900/20 text-red-500' },
  check: { icon: ShieldCheck, tone: 'bg-[#E7F4F2] dark:bg-teal-900/20 text-[#13A89E]' },
}

/** One line of the stock ledger. `showItem` adds the item name, for campus-wide lists. */
export function MovementRow({ m, showItem = false }: { m: InventoryMovement; showItem?: boolean }) {
  const { icon: Icon, tone } = MOVEMENT_ICON[m.type]
  const unit = m.item?.unit || 'piece'
  const detail = [
    m.type === 'issue' || m.type === 'return' || (m.type === 'write_off' && (m.issuedTo || m.issuedToName || m.issuedToGroup))
      ? `${m.type === 'issue' ? 'to' : 'from'} ${holderOf(m)}`
      : null,
    m.type === 'write_off' && m.reason ? WRITE_OFF_REASONS[m.reason] : null,
    m.supplier,
    m.reference ? `Ref ${m.reference}` : null,
    m.note,
  ].filter(Boolean)
  return (
    <div className={`flex items-center gap-3 p-3 ${card}`}>
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${tone}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
          {MOVEMENT_LABELS[m.type]}{' '}
          {m.type === 'check'
            ? m.condition ? `· ${CONDITIONS[m.condition] || m.condition}` : ''
            : m.type === 'adjust' ? plural(m.balanceAfter, unit) : plural(m.quantity, unit)}
          {showItem && m.item && <span className="font-normal text-gray-500 dark:text-gray-400"> · {m.item.name}</span>}
        </p>
        <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
          {day(m.date)}
          {m.performedBy ? ` · by ${m.performedBy.firstName} ${m.performedBy.lastName}` : ''}
          {detail.length ? ` · ${detail.join(' · ')}` : ''}
        </p>
      </div>
      {m.type === 'issue' && m.open && <span className="hidden sm:inline-flex"><Chip>Out</Chip></span>}
      {m.type !== 'check' && <div className="text-right flex-shrink-0">
        <p
          className={`text-sm font-semibold tabular-nums ${
            m.delta > 0 ? 'text-emerald-600 dark:text-emerald-400' : m.delta < 0 ? 'text-gray-900 dark:text-white' : 'text-gray-400'
          }`}
        >
          {m.delta > 0 ? '+' : ''}{m.delta.toLocaleString()}
        </p>
        <p className="text-[11px] text-gray-400 tabular-nums whitespace-nowrap">Left {m.balanceAfter.toLocaleString()}</p>
      </div>}
    </div>
  )
}
