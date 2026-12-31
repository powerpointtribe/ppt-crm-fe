import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Sheet, field, fieldLabel, primaryButton, quietButton } from '@/components/ui/Kit'
import { inventoryService, CONDITIONS, type InventoryItem } from '@/services/inventory'
import { showToast } from '@/utils/toast'

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const inDays = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return iso(d)
}

const QUICK: { label: string; days: number }[] = [
  { label: 'Tomorrow', days: 1 },
  { label: '1 week', days: 7 },
  { label: '1 month', days: 30 },
  { label: '3 months', days: 91 },
  { label: '6 months', days: 182 },
]

/**
 * `remind` picks the day to be reminded to check an item.
 * `done` records that it was checked, and can set the next reminder.
 */
export default function CheckSheet({
  item,
  mode,
  onClose,
  onDone,
}: {
  item: InventoryItem
  mode: 'remind' | 'done'
  onClose: () => void
  onDone: () => void
}) {
  const remind = mode === 'remind'
  const current = item.checkReminder
  const [date, setDate] = useState(remind ? (current ? current.date.slice(0, 10) : inDays(7)) : '')
  const [note, setNote] = useState(remind ? current?.note || '' : '')
  const [condition, setCondition] = useState(item.condition || 'good')
  const [saving, setSaving] = useState(false)

  const past = !!date && date < iso(new Date())
  const problem = remind && !date ? 'Pick a day' : past ? 'Pick today or a later day' : null

  const submit = async () => {
    if (problem || saving) return
    setSaving(true)
    try {
      if (remind) {
        await inventoryService.setCheckReminder(item._id, { date, note: note.trim() })
        showToast.success('Reminder set')
      } else {
        await inventoryService.recordCheck(item._id, { condition, note: note.trim(), nextDate: date || undefined })
        showToast.success(date ? 'Check recorded, next reminder set' : 'Check recorded')
      }
      onDone()
    } catch (err: any) {
      showToast.error(err?.response?.data?.message || 'Could not save')
      setSaving(false)
    }
  }

  const dayPicker = (label: string, optional: boolean) => (
    <div>
      <label htmlFor="check-date" className={fieldLabel}>
        {label} {optional && <span className="font-normal text-gray-400">(optional)</span>}
      </label>
      <input id="check-date" type="date" min={iso(new Date())} value={date} onChange={(e) => setDate(e.target.value)} className={field} />
      <div className="mt-2 flex flex-wrap gap-1.5">
        {QUICK.map((q) => {
          const value = inDays(q.days)
          const on = date === value
          return (
            <button
              key={q.label}
              type="button"
              onClick={() => setDate(on && optional ? '' : value)}
              className={`h-7 px-2.5 rounded-full border text-xs font-medium transition ${
                on
                  ? 'border-[#13A89E] bg-[#E7F4F2] dark:bg-teal-900/20 text-[#0f8f86]'
                  : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-[#13A89E]/40'
              }`}
            >
              {q.label}
            </button>
          )
        })}
      </div>
      {problem && date && <p className="mt-1 text-[11px] text-red-500">{problem}</p>}
    </div>
  )

  return (
    <Sheet
      title={`${remind ? 'Remind me to check' : 'Mark as checked'} · ${item.name}`}
      hint={
        remind
          ? 'On that day it shows in your notifications and under "To check".'
          : 'Record what you found. It goes into the item history.'
      }
      onClose={onClose}
      onSubmit={submit}
      footer={
        <>
          <button type="button" onClick={onClose} className={quietButton}>Cancel</button>
          <button type="submit" disabled={!!problem || saving} className={primaryButton}>
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {remind ? 'Set reminder' : 'Save check'}
          </button>
        </>
      }
    >
      {!remind && (
        <div>
          <span className={fieldLabel}>Condition found</span>
          <div className="grid grid-cols-2 gap-1.5">
            {Object.entries(CONDITIONS).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={condition === key}
                onClick={() => setCondition(key)}
                className={`h-9 rounded-lg border text-sm font-medium transition ${
                  condition === key
                    ? 'border-[#13A89E] bg-[#E7F4F2] dark:bg-teal-900/20 text-[#0f8f86]'
                    : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-[#13A89E]/40'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
      {remind && dayPicker('Remind me on', false)}
      <div>
        <label htmlFor="check-note" className={fieldLabel}>
          {remind ? 'What to check' : 'Note'} <span className="font-normal text-gray-400">(optional)</span>
        </label>
        <input
          id="check-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={200}
          placeholder={remind ? 'e.g. Batteries and cables' : 'e.g. One cable replaced'}
          className={field}
        />
      </div>
      {!remind && dayPicker('Remind me to check again on', true)}
    </Sheet>
  )
}
