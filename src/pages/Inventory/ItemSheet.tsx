import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Sheet, field, fieldLabel, primaryButton, quietButton } from '@/components/ui/Kit'
import { Segmented } from '@/components/ui/Listing'
import {
  inventoryService,
  CONDITIONS,
  UNITS,
  type InventoryCategory,
  type InventoryItem,
  type ItemInput,
  type ItemKind,
} from '@/services/inventory'
import { showToast } from '@/utils/toast'

const optional = <span className="font-normal text-gray-400">(optional)</span>
const day = (d?: string) => (d ? d.split('T')[0] : '')

/** Add an item, or edit one. Stock itself is never edited here, only through movements. */
export default function ItemSheet({
  campusId,
  categories,
  item,
  onClose,
  onSaved,
}: {
  campusId: string
  categories: InventoryCategory[]
  item?: InventoryItem
  onClose: () => void
  onSaved: (item: InventoryItem) => void
}) {
  const [kind, setKind] = useState<ItemKind>(item?.kind || 'consumable')
  const [name, setName] = useState(item?.name || '')
  const [category, setCategory] = useState(item?.category?._id || '')
  const [unit, setUnit] = useState(item?.unit || 'piece')
  const [opening, setOpening] = useState('')
  const [unitCost, setUnitCost] = useState(item ? String(item.unitCost || '') : '')
  const [reorder, setReorder] = useState(item ? String(item.reorderLevel || '') : '')
  const [location, setLocation] = useState(item?.location || '')
  const [supplier, setSupplier] = useState(item?.supplier || '')
  const [expiry, setExpiry] = useState(day(item?.expiryDate))
  const [serial, setSerial] = useState(item?.serialNumber || '')
  const [condition, setCondition] = useState(item?.condition || 'good')
  const [notes, setNotes] = useState(item?.notes || '')
  const [saving, setSaving] = useState(false)

  const ready = !!name.trim() && !saving

  const submit = async () => {
    if (!ready) return
    setSaving(true)
    const body: ItemInput = {
      name: name.trim(),
      kind,
      unit,
      reorderLevel: Number(reorder) || 0,
      unitCost: Number(unitCost) || 0,
      location: location.trim(),
      supplier: supplier.trim(),
      notes: notes.trim(),
    }
    if (kind === 'asset') {
      body.serialNumber = serial.trim()
      body.condition = condition
    } else if (expiry || item) {
      body.expiryDate = expiry || null
    }
    try {
      let saved: InventoryItem
      if (item) {
        // Send blanks too, so a cleared field is really cleared.
        saved = await inventoryService.updateItem(item._id, { ...body, category: category || null })
      } else {
        saved = await inventoryService.createItem(campusId, {
          ...body,
          category: category || undefined,
          openingQuantity: Number(opening) || 0,
        })
      }
      showToast.success(item ? 'Item updated' : 'Item added')
      onSaved(saved)
    } catch (err: any) {
      const msg = err?.response?.data?.message
      showToast.error(Array.isArray(msg) ? msg[0] : msg || 'Could not save the item')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet
      wide
      title={item ? `Edit ${item.name}` : 'Add an item'}
      hint={item ? `${item.code} · stock changes go through Receive, Issue or Count` : 'Something the church keeps, uses or lends out.'}
      onClose={onClose}
      onSubmit={submit}
      footer={
        <>
          <button type="button" onClick={onClose} className={quietButton}>Cancel</button>
          <button type="submit" disabled={!ready} className={primaryButton}>
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {item ? 'Save changes' : 'Add item'}
          </button>
        </>
      }
    >
      <div>
        <span className={fieldLabel}>What kind of item</span>
        <Segmented
          label="Kind of item"
          value={kind}
          onChange={setKind}
          options={[
            { key: 'consumable', label: 'Supplies (used up)' },
            { key: 'asset', label: 'Equipment (kept, lent out)' },
          ]}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="it-name" className={fieldLabel}>Name</label>
          <input id="it-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder={kind === 'asset' ? 'e.g. Wireless microphone' : 'e.g. Communion cups'} className={field} />
        </div>
        <div>
          <label htmlFor="it-cat" className={fieldLabel}>Category {optional}</label>
          <select id="it-cat" value={category} onChange={(e) => setCategory(e.target.value)} className={field}>
            <option value="">None</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div>
          <label htmlFor="it-unit" className={fieldLabel}>Counted in</label>
          <select id="it-unit" value={unit} onChange={(e) => setUnit(e.target.value)} className={field}>
            {UNITS.map((u) => (
              <option key={u} value={u}>{u}s</option>
            ))}
          </select>
        </div>
        {!item && (
          <div>
            <label htmlFor="it-open" className={fieldLabel}>In stock now</label>
            <input id="it-open" type="number" min={0} step="any" inputMode="decimal" value={opening} onChange={(e) => setOpening(e.target.value)} placeholder="0" className={field} />
          </div>
        )}
        <div>
          <label htmlFor="it-cost" className={fieldLabel}>Cost each (₦)</label>
          <input id="it-cost" type="number" min={0} step="any" inputMode="decimal" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} placeholder="0" className={field} />
        </div>
        <div>
          <label htmlFor="it-reorder" className={fieldLabel}>Warn me at</label>
          <input id="it-reorder" type="number" min={0} step="any" inputMode="decimal" value={reorder} onChange={(e) => setReorder(e.target.value)} placeholder="Off" className={field} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="it-loc" className={fieldLabel}>Where it is kept {optional}</label>
          <input id="it-loc" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Store room, shelf 2" className={field} />
        </div>
        <div>
          <label htmlFor="it-sup" className={fieldLabel}>Usual supplier {optional}</label>
          <input id="it-sup" value={supplier} onChange={(e) => setSupplier(e.target.value)} className={field} />
        </div>
      </div>

      {kind === 'asset' ? (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="it-serial" className={fieldLabel}>Serial number {optional}</label>
            <input id="it-serial" value={serial} onChange={(e) => setSerial(e.target.value)} className={field} />
          </div>
          <div>
            <label htmlFor="it-cond" className={fieldLabel}>Condition</label>
            <select id="it-cond" value={condition} onChange={(e) => setCondition(e.target.value)} className={field}>
              {Object.entries(CONDITIONS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="it-exp" className={fieldLabel}>Expires on {optional}</label>
            <input id="it-exp" type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} className={field} />
          </div>
        </div>
      )}

      <div>
        <label htmlFor="it-notes" className={fieldLabel}>Notes {optional}</label>
        <textarea id="it-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} className={`${field} h-auto py-2`} />
      </div>
    </Sheet>
  )
}
