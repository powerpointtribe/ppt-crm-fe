import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Calendar, Copy, Eye, Trash2 } from 'lucide-react'
import Layout from '@/components/Layout'
import Modal from '@/components/ui/Modal'
import { getWeeklyOrders, createWeeklyOrder, copyFromPrevious, deleteWeeklyOrder, getSoProducts } from '@/services/sunday-orders'
import { showToast } from '@/utils/toast'
import type { SoWeeklyOrder, SoProduct } from '@/types/sunday-orders'

const naira = (v: number) => `\u20A6${v.toLocaleString()}`

const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

function completionBadge(pct: number) {
  if (pct >= 100) return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
  if (pct >= 50) return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
  return 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
}

interface ItemRow {
  product: string
  productName: string
  quantity: string
  costPrice: string
  sellPrice: string
}

export default function SundayOrdersWeeklyOrders() {
  const navigate = useNavigate()
  const [orders, setOrders] = useState<SoWeeklyOrder[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)

  const [showCreate, setShowCreate] = useState(false)
  const [products, setProducts] = useState<SoProduct[]>([])
  const [createDate, setCreateDate] = useState('')
  const [createNotes, setCreateNotes] = useState('')
  const [items, setItems] = useState<ItemRow[]>([])
  const [saving, setSaving] = useState(false)
  const [copying, setCopying] = useState(false)

  const [toDelete, setToDelete] = useState<SoWeeklyOrder | null>(null)
  const [deleting, setDeleting] = useState(false)

  const limit = 20

  const load = async () => {
    try {
      setLoading(true)
      const res = await getWeeklyOrders({ page, limit, sort: '-date' })
      setOrders(res.data)
      setTotal(res.total)
    } catch {
      showToast.error('Failed to load weekly orders')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [page])

  const openCreate = async () => {
    setCreateDate(new Date().toISOString().slice(0, 10))
    setCreateNotes('')
    setItems([])
    setShowCreate(true)
    try {
      const res = await getSoProducts({ limit: 100, isActive: true })
      setProducts(res.data)
    } catch {
      showToast.error('Failed to load products')
    }
  }

  const addItem = () => {
    setItems([...items, { product: '', productName: '', quantity: '1', costPrice: '', sellPrice: '' }])
  }

  const updateItem = (index: number, field: keyof ItemRow, value: string) => {
    const updated = [...items]
    updated[index] = { ...updated[index], [field]: value }
    if (field === 'product') {
      const p = products.find((pr) => pr._id === value)
      if (p) {
        updated[index].productName = p.name
        updated[index].costPrice = String(p.defaultCostPrice)
        updated[index].sellPrice = String(p.defaultSellPrice)
      }
    }
    setItems(updated)
  }

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index))
  }

  const handleCreate = async () => {
    if (!createDate) { showToast.error('Date is required'); return }
    if (items.length === 0) { showToast.error('Add at least one item'); return }

    const orderItems = items.map((it) => ({
      product: it.product,
      productName: it.productName,
      quantity: parseInt(it.quantity) || 0,
      costPrice: parseFloat(it.costPrice) || 0,
      sellPrice: parseFloat(it.sellPrice) || 0,
    }))

    if (orderItems.some((it) => !it.product || it.quantity <= 0)) {
      showToast.error('All items need a product and valid quantity')
      return
    }

    try {
      setSaving(true)
      const created = await createWeeklyOrder({ date: createDate, notes: createNotes || undefined, items: orderItems as any })
      showToast.success('Weekly order created')
      setShowCreate(false)
      navigate(`/sunday-orders/weekly-orders/${created._id}`)
    } catch {
      showToast.error('Failed to create weekly order')
    } finally {
      setSaving(false)
    }
  }

  const handleCopy = async () => {
    try {
      setCopying(true)
      const created = await copyFromPrevious()
      showToast.success('Copied from previous week')
      navigate(`/sunday-orders/weekly-orders/${created._id}`)
    } catch {
      showToast.error('Failed to copy from previous week')
    } finally {
      setCopying(false)
    }
  }

  const handleDelete = async () => {
    if (!toDelete) return
    try {
      setDeleting(true)
      await deleteWeeklyOrder(toDelete._id)
      showToast.success('Weekly order deleted')
      setToDelete(null)
      load()
    } catch {
      showToast.error('Failed to delete weekly order')
    } finally {
      setDeleting(false)
    }
  }

  const totalPages = Math.ceil(total / limit)

  return (
    <Layout title="Weekly Orders" subtitle="Sunday Orders">
      <div className="space-y-4">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <p className="text-sm text-gray-500 dark:text-gray-400">{total} order{total !== 1 ? 's' : ''}</p>
          <div className="flex gap-2">
            <button
              onClick={handleCopy}
              disabled={copying}
              className="flex items-center gap-2 px-4 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300 disabled:opacity-50"
            >
              <Copy className="w-4 h-4" /> {copying ? 'Copying...' : 'Copy Previous'}
            </button>
            <button
              onClick={openCreate}
              className="flex items-center gap-2 px-4 py-2 bg-[#13A89E] hover:bg-[#0F8C83] text-white text-sm font-medium rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" /> New Order
            </button>
          </div>
        </div>

        {/* Orders List */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                  <th className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Date</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Items</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Revenue</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Profit</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Sales %</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 6 }).map((_, j) => (
                        <td key={j} className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" /></td>
                      ))}
                    </tr>
                  ))
                ) : orders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-gray-500 dark:text-gray-400">
                      <Calendar className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      <p>No weekly orders yet</p>
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors cursor-pointer" onClick={() => navigate(`/sunday-orders/weekly-orders/${o._id}`)}>
                      <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{fmtDate(o.date)}</td>
                      <td className="px-4 py-3 text-center text-gray-600 dark:text-gray-300">{o.items.length}</td>
                      <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-300">{naira(o.hasSalesData ? o.actualTotalRevenue : o.totalRevenue)}</td>
                      <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-300">{naira(o.hasSalesData ? o.trueNetProfit : o.totalProfit)}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-block px-2 py-0.5 text-xs font-medium rounded-full ${completionBadge(o.salesCompletionPercentage)}`}>
                          {o.salesCompletionPercentage.toFixed(0)}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => navigate(`/sunday-orders/weekly-orders/${o._id}`)} className="p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors" title="View">
                            <Eye className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                          </button>
                          <button onClick={() => setToDelete(o)} className="p-1.5 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors" title="Delete">
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </button>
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

      {/* Create Modal */}
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="New Weekly Order" size="lg">
        <div className="space-y-4 p-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date</label>
              <input
                type="date"
                value={createDate}
                onChange={(e) => setCreateDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
              <input
                type="text"
                value={createNotes}
                onChange={(e) => setCreateNotes(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent"
                placeholder="Optional notes"
              />
            </div>
          </div>

          {/* Items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Order Items</label>
              <button onClick={addItem} className="text-xs text-[#13A89E] hover:text-[#0F8C83] font-medium">+ Add Item</button>
            </div>
            {items.length === 0 ? (
              <p className="text-sm text-gray-400 dark:text-gray-500 text-center py-4 border border-dashed border-gray-200 dark:border-gray-700 rounded-lg">
                No items yet. Click "Add Item" to start.
              </p>
            ) : (
              <div className="space-y-2">
                {items.map((item, i) => (
                  <div key={i} className="grid grid-cols-12 gap-2 items-end">
                    <div className="col-span-4">
                      {i === 0 && <label className="block text-xs text-gray-500 mb-1">Product</label>}
                      <select
                        value={item.product}
                        onChange={(e) => updateItem(i, 'product', e.target.value)}
                        className="w-full px-2 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                      >
                        <option value="">Select...</option>
                        {products.filter(p => p.isActive).map((p) => (
                          <option key={p._id} value={p._id}>{p.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-2">
                      {i === 0 && <label className="block text-xs text-gray-500 mb-1">Qty</label>}
                      <input type="number" value={item.quantity} onChange={(e) => updateItem(i, 'quantity', e.target.value)} min={1} className="w-full px-2 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white" />
                    </div>
                    <div className="col-span-2">
                      {i === 0 && <label className="block text-xs text-gray-500 mb-1">Cost</label>}
                      <input type="number" value={item.costPrice} onChange={(e) => updateItem(i, 'costPrice', e.target.value)} min={0} className="w-full px-2 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white" />
                    </div>
                    <div className="col-span-2">
                      {i === 0 && <label className="block text-xs text-gray-500 mb-1">Sell</label>}
                      <input type="number" value={item.sellPrice} onChange={(e) => updateItem(i, 'sellPrice', e.target.value)} min={0} className="w-full px-2 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white" />
                    </div>
                    <div className="col-span-2 flex justify-center">
                      <button onClick={() => removeItem(i)} className="p-1.5 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300">Cancel</button>
            <button onClick={handleCreate} disabled={saving} className="px-4 py-2 text-sm bg-[#13A89E] hover:bg-[#0F8C83] text-white rounded-lg transition-colors disabled:opacity-50">
              {saving ? 'Creating...' : 'Create Order'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <Modal isOpen={!!toDelete} onClose={() => setToDelete(null)} title="Delete Weekly Order" size="sm">
        <div className="p-1">
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
            Delete the order from <strong>{toDelete ? fmtDate(toDelete.date) : ''}</strong>? This cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <button onClick={() => setToDelete(null)} className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300">Cancel</button>
            <button onClick={handleDelete} disabled={deleting} className="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors disabled:opacity-50">
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </Modal>
    </Layout>
  )
}
