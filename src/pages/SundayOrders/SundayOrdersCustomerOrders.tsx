import { useState, useEffect } from 'react'
import { Plus, Search, ShoppingCart, Eye } from 'lucide-react'
import Layout from '@/components/Layout'
import Modal from '@/components/ui/Modal'
import {
  getCustomerOrders, createCustomerOrder, updateCustomerOrderStatus,
  getStatusCounts, getSoProductsWithStock,
} from '@/services/sunday-orders'
import { showToast } from '@/utils/toast'
import type { SoCustomerOrder, SoProductWithStock } from '@/types/sunday-orders'

const naira = (v: number) => `\u20A6${v.toLocaleString()}`
const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

const STATUS_OPTIONS = ['pending', 'preparing', 'ready', 'completed', 'cancelled'] as const
const PAYMENT_METHODS = [
  { value: 'pay_on_collection', label: 'Pay on Collection' },
  { value: 'pay_now', label: 'Pay Now' },
]

function statusBadge(s: string) {
  const map: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
    preparing: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    ready: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
    completed: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    cancelled: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  }
  return map[s] || 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
}

interface OrderItemRow {
  product: string
  productName: string
  quantity: string
  unitPrice: string
  availableStock: number
}

export default function SundayOrdersCustomerOrders() {
  const [orders, setOrders] = useState<SoCustomerOrder[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({})

  const [showCreate, setShowCreate] = useState(false)
  const [products, setProducts] = useState<SoProductWithStock[]>([])
  const [createForm, setCreateForm] = useState({ customerName: '', phoneNumber: '', paymentMethod: 'pay_on_collection', collectionNotes: '' })
  const [createItems, setCreateItems] = useState<OrderItemRow[]>([])
  const [saving, setSaving] = useState(false)

  const [detailOrder, setDetailOrder] = useState<SoCustomerOrder | null>(null)

  const limit = 20

  const load = async (p = page) => {
    try {
      setLoading(true)
      const params: Record<string, any> = { page: p, limit }
      if (search.trim()) params.search = search.trim()
      if (statusFilter) params.status = statusFilter
      const [res, counts] = await Promise.all([
        getCustomerOrders(params),
        getStatusCounts(),
      ])
      setOrders(res.data)
      setTotal(res.total)
      setStatusCounts(counts)
    } catch {
      showToast.error('Failed to load customer orders')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [page, statusFilter])

  const handleSearch = () => { setPage(1); load(1) }

  const openCreate = async () => {
    setCreateForm({ customerName: '', phoneNumber: '', paymentMethod: 'pay_on_collection', collectionNotes: '' })
    setCreateItems([])
    setShowCreate(true)
    try {
      const data = await getSoProductsWithStock()
      setProducts(data)
    } catch {
      showToast.error('Failed to load products')
    }
  }

  const addOrderItem = () => {
    setCreateItems([...createItems, { product: '', productName: '', quantity: '1', unitPrice: '', availableStock: 0 }])
  }

  const updateOrderItem = (i: number, field: keyof OrderItemRow, value: string) => {
    const updated = [...createItems]
    updated[i] = { ...updated[i], [field]: value }
    if (field === 'product') {
      const p = products.find((pr) => pr._id === value)
      if (p) {
        updated[i].productName = p.name
        updated[i].unitPrice = String(p.defaultSellPrice)
        updated[i].availableStock = p.availableStock
      }
    }
    setCreateItems(updated)
  }

  const removeOrderItem = (i: number) => setCreateItems(createItems.filter((_, idx) => idx !== i))

  const handleCreate = async () => {
    if (!createForm.customerName.trim()) { showToast.error('Customer name is required'); return }
    if (createItems.length === 0) { showToast.error('Add at least one item'); return }

    const items = createItems.map((it) => ({
      product: it.product,
      productName: it.productName,
      quantity: parseInt(it.quantity) || 0,
      unitPrice: parseFloat(it.unitPrice) || 0,
    }))

    if (items.some((it) => !it.product || it.quantity <= 0)) {
      showToast.error('All items need a product and valid quantity')
      return
    }

    try {
      setSaving(true)
      await createCustomerOrder({
        customerName: createForm.customerName.trim(),
        phoneNumber: createForm.phoneNumber.trim() || undefined,
        paymentMethod: createForm.paymentMethod as any,
        collectionNotes: createForm.collectionNotes.trim() || undefined,
        items,
      } as any)
      showToast.success('Customer order created')
      setShowCreate(false)
      load()
    } catch {
      showToast.error('Failed to create customer order')
    } finally {
      setSaving(false)
    }
  }

  const handleStatusUpdate = async (orderId: string, newStatus: string) => {
    try {
      await updateCustomerOrderStatus(orderId, newStatus)
      showToast.success('Status updated')
      load()
      if (detailOrder?._id === orderId) {
        setDetailOrder({ ...detailOrder, status: newStatus as any })
      }
    } catch {
      showToast.error('Failed to update status')
    }
  }

  const totalPages = Math.ceil(total / limit)

  return (
    <Layout title="Customer Orders" subtitle="Sunday Orders">
      <div className="space-y-4">
        {/* Status count tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => { setStatusFilter(''); setPage(1) }}
            className={`px-3 py-1 text-xs rounded-full border transition-colors ${!statusFilter ? 'bg-[#13A89E] text-white border-[#13A89E]' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
          >
            All ({Object.values(statusCounts).reduce((a, b) => a + b, 0)})
          </button>
          {STATUS_OPTIONS.map((s) => (
            <button
              key={s}
              onClick={() => { setStatusFilter(s); setPage(1) }}
              className={`px-3 py-1 text-xs rounded-full border transition-colors capitalize ${statusFilter === s ? 'bg-[#13A89E] text-white border-[#13A89E]' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
            >
              {s} ({statusCounts[s] || 0})
            </button>
          ))}
        </div>

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by customer or reference..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent"
              />
            </div>
          </div>
          <button
            onClick={openCreate}
            className="flex items-center gap-2 px-4 py-2 bg-[#13A89E] hover:bg-[#0F8C83] text-white text-sm font-medium rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" /> New Order
          </button>
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                  <th className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Reference</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Customer</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Date</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Total</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Payment</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Status</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 7 }).map((_, j) => (
                        <td key={j} className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" /></td>
                      ))}
                    </tr>
                  ))
                ) : orders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-gray-500 dark:text-gray-400">
                      <ShoppingCart className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      <p>No customer orders found</p>
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs text-gray-900 dark:text-white">{o.orderReference}</td>
                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{o.customerName}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{fmtDate(o.orderDate)}</td>
                      <td className="px-4 py-3 text-right font-medium text-gray-900 dark:text-white">{naira(o.totalAmount)}</td>
                      <td className="px-4 py-3 text-center">
                        <span className="text-xs text-gray-500 dark:text-gray-400 capitalize">{o.paymentMethod.replace(/_/g, ' ')}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <select
                          value={o.status}
                          onChange={(e) => handleStatusUpdate(o._id, e.target.value)}
                          className={`text-xs font-medium rounded-full px-2 py-0.5 border-0 cursor-pointer ${statusBadge(o.status)}`}
                        >
                          {STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s} className="text-gray-900">{s}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => setDetailOrder(o)} className="p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors" title="View">
                          <Eye className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                        </button>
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
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="New Customer Order" size="lg">
        <div className="space-y-4 p-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Customer Name</label>
              <input type="text" value={createForm.customerName} onChange={(e) => setCreateForm({ ...createForm, customerName: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent" placeholder="Customer name" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone Number</label>
              <input type="text" value={createForm.phoneNumber} onChange={(e) => setCreateForm({ ...createForm, phoneNumber: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent" placeholder="Optional" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Payment Method</label>
              <select value={createForm.paymentMethod} onChange={(e) => setCreateForm({ ...createForm, paymentMethod: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent">
                {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Collection Notes</label>
              <input type="text" value={createForm.collectionNotes} onChange={(e) => setCreateForm({ ...createForm, collectionNotes: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent" placeholder="Optional" />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Items</label>
              <button onClick={addOrderItem} className="text-xs text-[#13A89E] hover:text-[#0F8C83] font-medium">+ Add Item</button>
            </div>
            {createItems.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4 border border-dashed border-gray-200 dark:border-gray-700 rounded-lg">No items. Click "Add Item" to start.</p>
            ) : (
              <div className="space-y-2">
                {createItems.map((item, i) => (
                  <div key={i} className="grid grid-cols-12 gap-2 items-end">
                    <div className="col-span-5">
                      {i === 0 && <label className="block text-xs text-gray-500 mb-1">Product</label>}
                      <select value={item.product} onChange={(e) => updateOrderItem(i, 'product', e.target.value)} className="w-full px-2 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
                        <option value="">Select...</option>
                        {products.filter(p => p.isActive).map((p) => (
                          <option key={p._id} value={p._id}>{p.name} (stock: {p.availableStock})</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-2">
                      {i === 0 && <label className="block text-xs text-gray-500 mb-1">Qty</label>}
                      <input type="number" value={item.quantity} onChange={(e) => updateOrderItem(i, 'quantity', e.target.value)} min={1} className="w-full px-2 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white" />
                    </div>
                    <div className="col-span-3">
                      {i === 0 && <label className="block text-xs text-gray-500 mb-1">Price</label>}
                      <input type="number" value={item.unitPrice} onChange={(e) => updateOrderItem(i, 'unitPrice', e.target.value)} min={0} className="w-full px-2 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white" />
                    </div>
                    <div className="col-span-2 flex justify-center">
                      <button onClick={() => removeOrderItem(i)} className="text-xs text-red-500 hover:text-red-700">Remove</button>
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

      {/* Detail Modal */}
      <Modal isOpen={!!detailOrder} onClose={() => setDetailOrder(null)} title={`Order ${detailOrder?.orderReference || ''}`}>
        {detailOrder && (
          <div className="space-y-4 p-1">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-gray-500 dark:text-gray-400">Customer:</span> <span className="text-gray-900 dark:text-white font-medium ml-1">{detailOrder.customerName}</span></div>
              <div><span className="text-gray-500 dark:text-gray-400">Phone:</span> <span className="text-gray-900 dark:text-white ml-1">{detailOrder.phoneNumber || 'N/A'}</span></div>
              <div><span className="text-gray-500 dark:text-gray-400">Date:</span> <span className="text-gray-900 dark:text-white ml-1">{fmtDate(detailOrder.orderDate)}</span></div>
              <div><span className="text-gray-500 dark:text-gray-400">Total:</span> <span className="text-gray-900 dark:text-white font-medium ml-1">{naira(detailOrder.totalAmount)}</span></div>
              <div><span className="text-gray-500 dark:text-gray-400">Payment:</span> <span className="text-gray-900 dark:text-white ml-1 capitalize">{detailOrder.paymentMethod.replace(/_/g, ' ')}</span></div>
              <div><span className="text-gray-500 dark:text-gray-400">Status:</span> <span className={`ml-1 px-2 py-0.5 text-xs font-medium rounded-full ${statusBadge(detailOrder.status)} capitalize`}>{detailOrder.status}</span></div>
            </div>
            {detailOrder.collectionNotes && (
              <div className="text-sm"><span className="text-gray-500 dark:text-gray-400">Notes:</span> <span className="text-gray-700 dark:text-gray-300 ml-1">{detailOrder.collectionNotes}</span></div>
            )}
            <div>
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Items</h4>
              <div className="space-y-1">
                {detailOrder.items.map((it, i) => (
                  <div key={i} className="flex justify-between text-sm py-1 border-b border-gray-100 dark:border-gray-700 last:border-0">
                    <span className="text-gray-700 dark:text-gray-300">{it.productName} x{it.quantity}</span>
                    <span className="text-gray-900 dark:text-white font-medium">{naira(it.unitPrice * it.quantity)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  )
}
