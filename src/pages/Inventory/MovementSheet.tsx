import { useEffect, useRef, useState } from 'react'
import { Check, Loader2 } from 'lucide-react'
import { Sheet, field, fieldLabel, naira, primaryButton, quietButton } from '@/components/ui/Kit'
import { SearchBox, Segmented } from '@/components/ui/Listing'
import { membersService } from '@/services/members-unified'
import {
  inventoryService,
  holderOf,
  plural,
  WRITE_OFF_REASONS,
  type InventoryItem,
  type InventoryMovement,
  type MovementInput,
  type StockMove,
} from '@/services/inventory'
import { showToast } from '@/utils/toast'

const today = () => new Date().toISOString().split('T')[0]

const COPY: Record<StockMove, { title: string; hint: string; action: string; done: string }> = {
  receive: { title: 'Receive stock', hint: 'New stock coming in: bought or donated.', action: 'Add to stock', done: 'Stock received' },
  issue: { title: 'Issue out', hint: 'Hand some to a person or group.', action: 'Issue', done: 'Issued' },
  return: { title: 'Record a return', hint: 'Something issued earlier has come back.', action: 'Record return', done: 'Return recorded' },
  adjust: { title: 'Stock count', hint: 'Enter what you actually counted. The difference is logged.', action: 'Save count', done: 'Count saved' },
  write_off: { title: 'Write off', hint: 'Remove stock that is damaged, expired or missing.', action: 'Write off', done: 'Written off' },
}

/**
 * One sheet for every stock movement. `loan` pre-selects the issue a return or
 * write-off belongs to.
 */
export default function MovementSheet({
  item,
  type,
  loan,
  onClose,
  onDone,
}: {
  item: InventoryItem
  type: StockMove
  loan?: InventoryMovement
  onClose: () => void
  onDone: () => void
}) {
  const copy = COPY[type]
  const isAsset = item.kind === 'asset'
  const [quantity, setQuantity] = useState(type === 'adjust' ? String(item.quantity) : loan ? String(loan.quantity - loan.returnedQuantity) : '')
  const [date, setDate] = useState(today())
  const [note, setNote] = useState('')
  const [reference, setReference] = useState('')
  const [unitCost, setUnitCost] = useState(item.unitCost ? String(item.unitCost) : '')
  const [supplier, setSupplier] = useState(item.supplier || '')
  const [reason, setReason] = useState('damaged')
  const [saving, setSaving] = useState(false)

  // Issue: who is taking it
  const [who, setWho] = useState<'member' | 'name'>('member')
  const [memberQuery, setMemberQuery] = useState('')
  const [results, setResults] = useState<any[]>([])
  const [member, setMember] = useState<any | null>(null)
  const [name, setName] = useState('')
  const [returnable, setReturnable] = useState(isAsset)
  const [dueDate, setDueDate] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout>>()

  // Return / write-off from loan: which loan
  const [loans, setLoans] = useState<InventoryMovement[]>(loan ? [loan] : [])
  const [loanId, setLoanId] = useState(loan?._id || '')
  const [fromLoan, setFromLoan] = useState(!!loan)

  useEffect(() => {
    if (loan || (type !== 'return' && type !== 'write_off') || item.issuedQuantity <= 0) return
    inventoryService
      .loans(item.branch, { item: item._id, limit: 100 })
      .then((r) => {
        setLoans(r.data)
        if (type === 'return' && r.data.length === 1) setLoanId(r.data[0]._id)
      })
      .catch(() => {})
  }, [item, type, loan])

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current)
    const q = memberQuery.trim()
    if (!q || member) {
      setResults([])
      return
    }
    timer.current = setTimeout(() => {
      membersService
        .getMembers({ search: q, limit: 5, page: 1 })
        .then((r) => setResults(r.items))
        .catch(() => setResults([]))
    }, 300)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [memberQuery, member])

  const n = Number(quantity)
  const usesLoan = type === 'return' || (type === 'write_off' && fromLoan)
  const chosenLoan = loans.find((l) => l._id === loanId)
  const stillOut = chosenLoan ? chosenLoan.quantity - chosenLoan.returnedQuantity : 0

  let problem = ''
  if (quantity === '' || Number.isNaN(n)) problem = 'Enter a quantity'
  else if (type === 'adjust' ? n < 0 : n <= 0) problem = 'Quantity must be more than zero'
  else if ((type === 'issue' || (type === 'write_off' && !fromLoan)) && n > item.quantity) problem = `Only ${item.quantity} on hand`
  else if (usesLoan && !chosenLoan) problem = 'Choose the loan'
  else if (usesLoan && n > stillOut) problem = `Only ${stillOut} still out on that loan`
  else if (type === 'issue' && who === 'member' && !member) problem = 'Choose who is taking it'
  else if (type === 'issue' && who === 'name' && !name.trim()) problem = 'Enter who is taking it'

  const after =
    type === 'adjust'
      ? n
      : type === 'receive' || type === 'return'
        ? item.quantity + n
        : type === 'write_off' && fromLoan
          ? item.quantity
          : item.quantity - n

  const submit = async () => {
    if (problem || saving) return
    setSaving(true)
    const body: MovementInput = { item: item._id, type, quantity: n, date, note: note.trim(), reference: reference.trim() }
    if (type === 'receive') {
      if (unitCost !== '') body.unitCost = Number(unitCost)
      body.supplier = supplier.trim()
    }
    if (type === 'issue') {
      if (who === 'member') body.issuedTo = member._id
      else body.issuedToName = name.trim()
      body.returnable = returnable
      if (returnable && dueDate) body.dueDate = dueDate
    }
    if (usesLoan) body.issue = loanId
    if (type === 'write_off') body.reason = reason
    try {
      await inventoryService.record(body)
      showToast.success(copy.done)
      onDone()
    } catch (err: any) {
      const msg = err?.response?.data?.message
      showToast.error(Array.isArray(msg) ? msg[0] : msg || 'Could not save. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet
      title={`${copy.title} · ${item.name}`}
      hint={copy.hint}
      onClose={onClose}
      onSubmit={submit}
      footer={
        <>
          <button type="button" onClick={onClose} className={quietButton}>Cancel</button>
          <button type="submit" disabled={!!problem || saving} className={primaryButton}>
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {copy.action}
          </button>
        </>
      }
    >
      {type === 'write_off' && item.issuedQuantity > 0 && !loan && (
        <Segmented
          label="Where is it"
          value={fromLoan ? 'loan' : 'shelf'}
          onChange={(v) => setFromLoan(v === 'loan')}
          options={[
            { key: 'shelf', label: 'From stock on hand' },
            { key: 'loan', label: 'Lost while on loan' },
          ]}
        />
      )}

      {usesLoan && (
        <div>
          <label htmlFor="mv-loan" className={fieldLabel}>Which loan</label>
          <select id="mv-loan" value={loanId} onChange={(e) => setLoanId(e.target.value)} className={field} disabled={!!loan}>
            <option value="">Choose…</option>
            {loans.map((l) => (
              <option key={l._id} value={l._id}>
                {holderOf(l)} · {l.quantity - l.returnedQuantity} out since{' '}
                {new Date(l.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
              </option>
            ))}
          </select>
          {loans.length === 0 && <p className="mt-1 text-xs text-gray-500">Nothing of this item is out on loan.</p>}
        </div>
      )}

      {type === 'issue' && (
        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className={`${fieldLabel} mb-0`}>Who is taking it</span>
            <Segmented
              label="Recipient type"
              value={who}
              onChange={setWho}
              options={[
                { key: 'member', label: 'A member' },
                { key: 'name', label: 'Someone else' },
              ]}
            />
          </div>
          {who === 'name' ? (
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name of the person or team" className={field} />
          ) : member ? (
            <div className="flex items-center justify-between gap-2 h-9 px-3 rounded-lg bg-[#E7F4F2] dark:bg-[#13A89E]/10 text-sm text-gray-900 dark:text-white">
              <span className="flex items-center gap-1.5 truncate">
                <Check className="w-3.5 h-3.5 text-[#13A89E]" />
                {member.firstName} {member.lastName}
              </span>
              <button type="button" onClick={() => { setMember(null); setMemberQuery('') }} className="text-xs font-medium text-[#13A89E]">Change</button>
            </div>
          ) : (
            <>
              <div className="flex"><SearchBox value={memberQuery} onChange={setMemberQuery} placeholder="Search a member by name" /></div>
              {results.length > 0 && (
                <ul className="mt-1 rounded-lg border border-gray-100 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
                  {results.map((m) => (
                    <li key={m._id}>
                      <button type="button" onClick={() => setMember(m)} className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-700/50">
                        <span className="font-medium text-gray-900 dark:text-white">{m.firstName} {m.lastName}</span>
                        <span className="ml-2 text-xs text-gray-500">{m.phone || m.email || ''}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="mv-qty" className={fieldLabel}>
            {type === 'adjust' ? `Counted (${item.unit}s)` : `Quantity (${item.unit}s)`}
          </label>
          <input id="mv-qty" type="number" min={0} step="any" inputMode="decimal" autoFocus value={quantity} onChange={(e) => setQuantity(e.target.value)} className={field} />
        </div>
        <div>
          <label htmlFor="mv-date" className={fieldLabel}>Date</label>
          <input id="mv-date" type="date" max={today()} value={date} onChange={(e) => setDate(e.target.value)} className={field} />
        </div>
      </div>

      {type === 'receive' && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="mv-cost" className={fieldLabel}>Cost per {item.unit} (₦)</label>
            <input id="mv-cost" type="number" min={0} step="any" inputMode="decimal" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} placeholder="0" className={field} />
          </div>
          <div>
            <label htmlFor="mv-supplier" className={fieldLabel}>Supplier <span className="font-normal text-gray-400">(optional)</span></label>
            <input id="mv-supplier" value={supplier} onChange={(e) => setSupplier(e.target.value)} className={field} />
          </div>
        </div>
      )}

      {type === 'issue' && (
        <div className="grid grid-cols-2 gap-3 items-end">
          <label className="flex items-center gap-2 h-9 text-sm text-gray-700 dark:text-gray-200">
            <input type="checkbox" checked={returnable} onChange={(e) => setReturnable(e.target.checked)} className="rounded border-gray-300 text-[#13A89E] focus:ring-[#13A89E]" />
            Expected back
          </label>
          {returnable && (
            <div>
              <label htmlFor="mv-due" className={fieldLabel}>Due back <span className="font-normal text-gray-400">(optional)</span></label>
              <input id="mv-due" type="date" min={today()} value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={field} />
            </div>
          )}
        </div>
      )}

      {type === 'write_off' && (
        <div>
          <label htmlFor="mv-reason" className={fieldLabel}>Reason</label>
          <select id="mv-reason" value={reason} onChange={(e) => setReason(e.target.value)} className={field}>
            {Object.entries(WRITE_OFF_REASONS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
      )}

      <div className={type === 'receive' ? 'grid grid-cols-2 gap-3' : ''}>
        {type === 'receive' && (
          <div>
            <label htmlFor="mv-ref" className={fieldLabel}>Receipt no. <span className="font-normal text-gray-400">(optional)</span></label>
            <input id="mv-ref" value={reference} onChange={(e) => setReference(e.target.value)} className={field} />
          </div>
        )}
        <div>
          <label htmlFor="mv-note" className={fieldLabel}>Note <span className="font-normal text-gray-400">(optional)</span></label>
          <input id="mv-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} className={field} />
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-[#F3FAF9] dark:bg-gray-700/40 text-xs">
        <span className="text-gray-500 dark:text-gray-400">
          On hand now <span className="font-semibold text-gray-900 dark:text-white tabular-nums">{plural(item.quantity, item.unit)}</span>
        </span>
        {problem ? (
          <span className="text-gray-500 dark:text-gray-400">{problem}</span>
        ) : (
          <span className="text-gray-500 dark:text-gray-400">
            After <span className="font-semibold text-[#0f7f78] dark:text-[#5fd0c7] tabular-nums">{plural(after, item.unit)}</span>
            {type === 'receive' && unitCost !== '' && n > 0 && <span className="ml-2">· {naira(n * Number(unitCost))}</span>}
            {type === 'adjust' && n !== item.quantity && (
              <span className="ml-2">({n > item.quantity ? '+' : ''}{n - item.quantity})</span>
            )}
          </span>
        )}
      </div>
    </Sheet>
  )
}
