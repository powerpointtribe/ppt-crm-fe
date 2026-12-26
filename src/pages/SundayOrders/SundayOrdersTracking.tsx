import { useState, useEffect } from 'react'
import { Plus, Edit, Trash2, Gift, Receipt } from 'lucide-react'
import Layout from '@/components/Layout'
import Modal from '@/components/ui/Modal'
import {
  getSoGiveaways, createSoGiveaway, updateSoGiveaway, deleteSoGiveaway,
  getSoExpenses, createSoExpense, updateSoExpense, deleteSoExpense,
  getExpenseCategories, getSoProducts, getWeeklyOrders,
} from '@/services/sunday-orders'
import { showToast } from '@/utils/toast'
import type { SoGiveaway, SoExpense, SoProduct, SoWeeklyOrder } from '@/types/sunday-orders'

const naira = (v: number) => `\u20A6${v.toLocaleString()}`
const fmtDate = (d: string) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'

type Tab = 'giveaways' | 'expenses'

// ── Giveaways Sub-Tab ──

function GiveawaysTab() {
  const [giveaways, setGiveaways] = useState<SoGiveaway[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)

  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<SoGiveaway | null>(null)
  const [form, setForm] = useState({ weeklyOrder: '', product: '', productName: '', quantity: '1', recipient: '', costPrice: '', dateGiven: '', notes: '' })
  const [saving, setSaving] = useState(false)

  const [products, setProducts] = useState<SoProduct[]>([])
  const [orders, setOrders] = useState<SoWeeklyOrder[]>([])

  const [toDelete, setToDelete] = useState<SoGiveaway | null>(null)
  const [deleting, setDeleting] = useState(false)

  const limit = 20

  const load = async () => {
    try {
      setLoading(true)
      const res = await getSoGiveaways({ page, limit })
      setGiveaways(res.data)
      setTotal(res.total)
    } catch {
      showToast.error('Failed to load giveaways')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [page])

  const openCreate = async () => {
    setEditing(null)
    setForm({ weeklyOrder: '', product: '', productName: '', quantity: '1', recipient: '', costPrice: '', dateGiven: new Date().toISOString().slice(0, 10), notes: '' })
    setShowForm(true)
    try {
      const [prodRes, orderRes] = await Promise.all([
        getSoProducts({ limit: 100, isActive: true }),
        getWeeklyOrders({ limit: 20, sort: '-date' }),
      ])
      setProducts(prodRes.data)
      setOrders(orderRes.data)
    } catch { /* ignore */ }
  }

  const openEdit = (g: SoGiveaway) => {
    setEditing(g)
    setForm({
      weeklyOrder: g.weeklyOrder,
      product: typeof g.product === 'string' ? g.product : g.product._id,
      productName: g.productName,
      quantity: String(g.quantity),
      recipient: g.recipient,
      costPrice: String(g.costPrice),
      dateGiven: g.dateGiven?.slice(0, 10) || '',
      notes: g.notes || '',
    })
    setShowForm(true)
    getSoProducts({ limit: 100, isActive: true }).then((r) => setProducts(r.data)).catch(() => {})
    getWeeklyOrders({ limit: 20, sort: '-date' }).then((r) => setOrders(r.data)).catch(() => {})
  }

  const handleSave = async () => {
    if (!form.product || !form.recipient.trim() || !form.weeklyOrder) {
      showToast.error('Product, weekly order and recipient are required')
      return
    }
    try {
      setSaving(true)
      const payload = {
        weeklyOrder: form.weeklyOrder,
        product: form.product,
        productName: form.productName,
        quantity: parseInt(form.quantity) || 1,
        recipient: form.recipient.trim(),
        costPrice: parseFloat(form.costPrice) || 0,
        dateGiven: form.dateGiven || undefined,
        notes: form.notes.trim() || undefined,
      }
      if (editing) {
        await updateSoGiveaway(editing._id, payload)
        showToast.success('Giveaway updated')
      } else {
        await createSoGiveaway(payload)
        showToast.success('Giveaway created')
      }
      setShowForm(false)
      load()
    } catch {
      showToast.error('Failed to save giveaway')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!toDelete) return
    try {
      setDeleting(true)
      await deleteSoGiveaway(toDelete._id)
      showToast.success('Giveaway deleted')
      setToDelete(null)
      load()
    } catch {
      showToast.error('Failed to delete giveaway')
    } finally {
      setDeleting(false)
    }
  }

  const totalPages = Math.ceil(total / limit)

  return (
    <>
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <p className="text-sm text-gray-500 dark:text-gray-400">{total} giveaway{total !== 1 ? 's' : ''}</p>
          <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 bg-[#13A89E] hover:bg-[#0F8C83] text-white text-sm font-medium rounded-lg transition-colors">
            <Plus className="w-4 h-4" /> Add Giveaway
          </button>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                  <th className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Product</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Qty</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Recipient</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Cost</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Date</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {loading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 6 }).map((_, j) => (
                        <td key={j} className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" /></td>
                      ))}
                    </tr>
                  ))
                ) : giveaways.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-gray-500 dark:text-gray-400">
                      <Gift className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      <p>No giveaways recorded</p>
                    </td>
                  </tr>
                ) : (
                  giveaways.map((g) => (
                    <tr key={g._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                      <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{g.productName}</td>
                      <td className="px-4 py-3 text-center text-gray-600 dark:text-gray-300">{g.quantity}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{g.recipient}</td>
                      <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-300">{naira(g.totalCost)}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{fmtDate(g.dateGiven)}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => openEdit(g)} className="p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"><Edit className="w-4 h-4 text-gray-500 dark:text-gray-400" /></button>
                          <button onClick={() => setToDelete(g)} className="p-1.5 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"><Trash2 className="w-4 h-4 text-red-500" /></button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 dark:border-gray-700">
              <span className="text-xs text-gray-500 dark:text-gray-400">Page {page} of {totalPages}</span>
              <div className="flex gap-1">
                <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1 text-xs rounded-md border border-gray-200 dark:border-gray-700 disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">Prev</button>
                <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="px-3 py-1 text-xs rounded-md border border-gray-200 dark:border-gray-700 disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">Next</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Giveaway Form Modal */}
      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editing ? 'Edit Giveaway' : 'New Giveaway'}>
        <div className="space-y-4 p-1">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Weekly Order</label>
            <select value={form.weeklyOrder} onChange={(e) => setForm({ ...form, weeklyOrder: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
              <option value="">Select order...</option>
              {orders.map((o) => <option key={o._id} value={o._id}>{fmtDate(o.date)}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Product</label>
            <select
              value={form.product}
              onChange={(e) => {
                const p = products.find((pr) => pr._id === e.target.value)
                setForm({ ...form, product: e.target.value, productName: p?.name || '', costPrice: String(p?.defaultCostPrice || 0) })
              }}
              className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            >
              <option value="">Select product...</option>
              {products.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Quantity</label>
              <input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} min={1} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Cost Price</label>
              <input type="number" value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: e.target.value })} min={0} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Recipient</label>
            <input type="text" value={form.recipient} onChange={(e) => setForm({ ...form, recipient: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white" placeholder="Who received it?" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date Given</label>
              <input type="date" value={form.dateGiven} onChange={(e) => setForm({ ...form, dateGiven: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
              <input type="text" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white" placeholder="Optional" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm bg-[#13A89E] hover:bg-[#0F8C83] text-white rounded-lg transition-colors disabled:opacity-50">
              {saving ? 'Saving...' : editing ? 'Update' : 'Create'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <Modal isOpen={!!toDelete} onClose={() => setToDelete(null)} title="Delete Giveaway" size="sm">
        <div className="p-1">
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Delete this giveaway record? This cannot be undone.</p>
          <div className="flex justify-end gap-2">
            <button onClick={() => setToDelete(null)} className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300">Cancel</button>
            <button onClick={handleDelete} disabled={deleting} className="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors disabled:opacity-50">
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </Modal>
    </>
  )
}

// ── Expenses Sub-Tab ──

function ExpensesTab() {
  const [expenses, setExpenses] = useState<SoExpense[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [categoryFilter, setCategoryFilter] = useState('')
  const [categories, setCategories] = useState<Array<{ value: string; label: string }>>([])

  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<SoExpense | null>(null)
  const [form, setForm] = useState({ weeklyOrder: '', category: '', amount: '', description: '', date: '', notes: '' })
  const [saving, setSaving] = useState(false)
  const [orders, setOrders] = useState<SoWeeklyOrder[]>([])

  const [toDelete, setToDelete] = useState<SoExpense | null>(null)
  const [deleting, setDeleting] = useState(false)

  const limit = 20

  const load = async () => {
    try {
      setLoading(true)
      const params: Record<string, any> = { page, limit }
      if (categoryFilter) params.category = categoryFilter
      const res = await getSoExpenses(params)
      setExpenses(res.data)
      setTotal(res.total)
    } catch {
      showToast.error('Failed to load expenses')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [page, categoryFilter])

  useEffect(() => {
    getExpenseCategories().then(setCategories).catch(() => {})
  }, [])

  const openCreate = async () => {
    setEditing(null)
    setForm({ weeklyOrder: '', category: '', amount: '', description: '', date: new Date().toISOString().slice(0, 10), notes: '' })
    setShowForm(true)
    try {
      const orderRes = await getWeeklyOrders({ limit: 20, sort: '-date' })
      setOrders(orderRes.data)
    } catch { /* ignore */ }
  }

  const openEdit = (e: SoExpense) => {
    setEditing(e)
    setForm({
      weeklyOrder: e.weeklyOrder || '',
      category: e.category,
      amount: String(e.amount),
      description: e.description,
      date: e.date?.slice(0, 10) || '',
      notes: e.notes || '',
    })
    setShowForm(true)
    getWeeklyOrders({ limit: 20, sort: '-date' }).then((r) => setOrders(r.data)).catch(() => {})
  }

  const handleSave = async () => {
    if (!form.category || !form.description.trim()) { showToast.error('Category and description are required'); return }
    const amount = parseFloat(form.amount)
    if (isNaN(amount) || amount <= 0) { showToast.error('Valid amount is required'); return }

    try {
      setSaving(true)
      const payload = {
        weeklyOrder: form.weeklyOrder || undefined,
        category: form.category,
        amount,
        description: form.description.trim(),
        date: form.date || undefined,
        notes: form.notes.trim() || undefined,
      }
      if (editing) {
        await updateSoExpense(editing._id, payload)
        showToast.success('Expense updated')
      } else {
        await createSoExpense(payload)
        showToast.success('Expense created')
      }
      setShowForm(false)
      load()
    } catch {
      showToast.error('Failed to save expense')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!toDelete) return
    try {
      setDeleting(true)
      await deleteSoExpense(toDelete._id)
      showToast.success('Expense deleted')
      setToDelete(null)
      load()
    } catch {
      showToast.error('Failed to delete expense')
    } finally {
      setDeleting(false)
    }
  }

  const totalPages = Math.ceil(total / limit)

  return (
    <>
      <div className="space-y-4">
        {/* Category filter */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => { setCategoryFilter(''); setPage(1) }}
            className={`px-3 py-1 text-xs rounded-full border transition-colors ${!categoryFilter ? 'bg-[#13A89E] text-white border-[#13A89E]' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c.value}
              onClick={() => { setCategoryFilter(c.value); setPage(1) }}
              className={`px-3 py-1 text-xs rounded-full border transition-colors ${categoryFilter === c.value ? 'bg-[#13A89E] text-white border-[#13A89E]' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex justify-between items-center">
          <p className="text-sm text-gray-500 dark:text-gray-400">{total} expense{total !== 1 ? 's' : ''}</p>
          <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 bg-[#13A89E] hover:bg-[#0F8C83] text-white text-sm font-medium rounded-lg transition-colors">
            <Plus className="w-4 h-4" /> Add Expense
          </button>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                  <th className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Category</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Description</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Amount</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Date</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Order Date</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {loading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 6 }).map((_, j) => (
                        <td key={j} className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" /></td>
                      ))}
                    </tr>
                  ))
                ) : expenses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-gray-500 dark:text-gray-400">
                      <Receipt className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      <p>No expenses recorded</p>
                    </td>
                  </tr>
                ) : (
                  expenses.map((e) => (
                    <tr key={e._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                      <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{e.categoryDisplay}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-300 max-w-[200px] truncate">{e.description}</td>
                      <td className="px-4 py-3 text-right text-gray-900 dark:text-white font-medium">{naira(e.amount)}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{fmtDate(e.date)}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{e.orderDate ? fmtDate(e.orderDate) : '-'}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => openEdit(e)} className="p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"><Edit className="w-4 h-4 text-gray-500 dark:text-gray-400" /></button>
                          <button onClick={() => setToDelete(e)} className="p-1.5 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"><Trash2 className="w-4 h-4 text-red-500" /></button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 dark:border-gray-700">
              <span className="text-xs text-gray-500 dark:text-gray-400">Page {page} of {totalPages}</span>
              <div className="flex gap-1">
                <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1 text-xs rounded-md border border-gray-200 dark:border-gray-700 disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">Prev</button>
                <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="px-3 py-1 text-xs rounded-md border border-gray-200 dark:border-gray-700 disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">Next</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Expense Form Modal */}
      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editing ? 'Edit Expense' : 'New Expense'}>
        <div className="space-y-4 p-1">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Weekly Order (optional)</label>
            <select value={form.weeklyOrder} onChange={(e) => setForm({ ...form, weeklyOrder: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
              <option value="">None</option>
              {orders.map((o) => <option key={o._id} value={o._id}>{fmtDate(o.date)}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
              <option value="">Select category...</option>
              {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Amount</label>
              <input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} min={0} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white" placeholder="0" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date</label>
              <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
            <input type="text" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white" placeholder="What was this expense for?" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
            <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white resize-none" placeholder="Optional" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm bg-[#13A89E] hover:bg-[#0F8C83] text-white rounded-lg transition-colors disabled:opacity-50">
              {saving ? 'Saving...' : editing ? 'Update' : 'Create'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <Modal isOpen={!!toDelete} onClose={() => setToDelete(null)} title="Delete Expense" size="sm">
        <div className="p-1">
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Delete this expense record? This cannot be undone.</p>
          <div className="flex justify-end gap-2">
            <button onClick={() => setToDelete(null)} className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300">Cancel</button>
            <button onClick={handleDelete} disabled={deleting} className="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors disabled:opacity-50">
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </Modal>
    </>
  )
}

// ── Main Tracking Page ──

export default function SundayOrdersTracking() {
  const [tab, setTab] = useState<Tab>('giveaways')

  return (
    <Layout title="Tracking" subtitle="Sunday Orders">
      <div className="space-y-4">
        {/* Tab Switcher */}
        <div className="flex border-b border-gray-200 dark:border-gray-700">
          <button
            onClick={() => setTab('giveaways')}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              tab === 'giveaways'
                ? 'border-[#13A89E] text-[#13A89E]'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            <Gift className="w-4 h-4" /> Giveaways
          </button>
          <button
            onClick={() => setTab('expenses')}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              tab === 'expenses'
                ? 'border-[#13A89E] text-[#13A89E]'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            <Receipt className="w-4 h-4" /> Expenses
          </button>
        </div>

        {tab === 'giveaways' ? <GiveawaysTab /> : <ExpensesTab />}
      </div>
    </Layout>
  )
}
