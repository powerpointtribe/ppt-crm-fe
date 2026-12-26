import { useState, useEffect } from 'react'
import { Plus, Edit, Trash2, Search, Package, ToggleLeft, ToggleRight } from 'lucide-react'
import Layout from '@/components/Layout'
import Modal from '@/components/ui/Modal'
import { getSoProducts, createSoProduct, updateSoProduct, deleteSoProduct } from '@/services/sunday-orders'
import { showToast } from '@/utils/toast'
import type { SoProduct } from '@/types/sunday-orders'

const naira = (v: number) => `\u20A6${v.toLocaleString()}`

interface FormState {
  name: string
  defaultCostPrice: string
  defaultSellPrice: string
  isActive: boolean
}

const EMPTY: FormState = { name: '', defaultCostPrice: '', defaultSellPrice: '', isActive: true }

export default function SundayOrdersProducts() {
  const [products, setProducts] = useState<SoProduct[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<SoProduct | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY)
  const [saving, setSaving] = useState(false)

  const [toDelete, setToDelete] = useState<SoProduct | null>(null)
  const [deleting, setDeleting] = useState(false)

  const limit = 20

  const load = async (p = page, q = search) => {
    try {
      setLoading(true)
      const res = await getSoProducts({ page: p, limit, search: q || undefined })
      setProducts(res.data)
      setTotal(res.total)
    } catch {
      showToast.error('Failed to load products')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [page])

  const handleSearch = () => {
    setPage(1)
    load(1, search)
  }

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY)
    setShowForm(true)
  }

  const openEdit = (p: SoProduct) => {
    setEditing(p)
    setForm({
      name: p.name,
      defaultCostPrice: String(p.defaultCostPrice),
      defaultSellPrice: String(p.defaultSellPrice),
      isActive: p.isActive,
    })
    setShowForm(true)
  }

  const handleSave = async () => {
    if (!form.name.trim()) { showToast.error('Name is required'); return }
    const cost = parseFloat(form.defaultCostPrice)
    const sell = parseFloat(form.defaultSellPrice)
    if (isNaN(cost) || isNaN(sell)) { showToast.error('Valid prices are required'); return }

    try {
      setSaving(true)
      const payload = { name: form.name.trim(), defaultCostPrice: cost, defaultSellPrice: sell, isActive: form.isActive }
      if (editing) {
        await updateSoProduct(editing._id, payload)
        showToast.success('Product updated')
      } else {
        await createSoProduct(payload)
        showToast.success('Product created')
      }
      setShowForm(false)
      load()
    } catch {
      showToast.error('Failed to save product')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!toDelete) return
    try {
      setDeleting(true)
      await deleteSoProduct(toDelete._id)
      showToast.success('Product deleted')
      setToDelete(null)
      load()
    } catch {
      showToast.error('Failed to delete product')
    } finally {
      setDeleting(false)
    }
  }

  const toggleActive = async (p: SoProduct) => {
    try {
      await updateSoProduct(p._id, { isActive: !p.isActive })
      showToast.success(`Product ${p.isActive ? 'deactivated' : 'activated'}`)
      load()
    } catch {
      showToast.error('Failed to update product')
    }
  }

  const profitMargin = (cost: number, sell: number) => {
    if (sell === 0) return '0%'
    return `${(((sell - cost) / sell) * 100).toFixed(1)}%`
  }

  const totalPages = Math.ceil(total / limit)

  return (
    <Layout title="Products" subtitle="Sunday Orders">
      <div className="space-y-4">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search products..."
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
            <Plus className="w-4 h-4" /> Add Product
          </button>
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                  <th className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Name</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Cost Price</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Sell Price</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Margin</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Status</th>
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
                ) : products.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-gray-500 dark:text-gray-400">
                      <Package className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      <p>No products found</p>
                    </td>
                  </tr>
                ) : (
                  products.map((p) => (
                    <tr key={p._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                      <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{p.name}</td>
                      <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-300">{naira(p.defaultCostPrice)}</td>
                      <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-300">{naira(p.defaultSellPrice)}</td>
                      <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-300">{profitMargin(p.defaultCostPrice, p.defaultSellPrice)}</td>
                      <td className="px-4 py-3 text-center">
                        <button onClick={() => toggleActive(p)} title={p.isActive ? 'Deactivate' : 'Activate'}>
                          {p.isActive ? (
                            <ToggleRight className="w-5 h-5 text-green-500 inline" />
                          ) : (
                            <ToggleLeft className="w-5 h-5 text-gray-400 inline" />
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => openEdit(p)} className="p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors" title="Edit">
                            <Edit className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                          </button>
                          <button onClick={() => setToDelete(p)} className="p-1.5 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors" title="Delete">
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

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 dark:border-gray-700">
              <span className="text-xs text-gray-500 dark:text-gray-400">
                Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}
              </span>
              <div className="flex gap-1">
                <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1 text-xs rounded-md border border-gray-200 dark:border-gray-700 disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">Prev</button>
                <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="px-3 py-1 text-xs rounded-md border border-gray-200 dark:border-gray-700 disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">Next</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create/Edit Modal */}
      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editing ? 'Edit Product' : 'New Product'}>
        <div className="space-y-4 p-1">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent"
              placeholder="Product name"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Cost Price</label>
              <input
                type="number"
                value={form.defaultCostPrice}
                onChange={(e) => setForm({ ...form, defaultCostPrice: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent"
                placeholder="0"
                min={0}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Sell Price</label>
              <input
                type="number"
                value={form.defaultSellPrice}
                onChange={(e) => setForm({ ...form, defaultSellPrice: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent"
                placeholder="0"
                min={0}
              />
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="w-4 h-4 rounded border-gray-300 text-[#13A89E] focus:ring-[#13A89E]"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">Active</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300">
              Cancel
            </button>
            <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm bg-[#13A89E] hover:bg-[#0F8C83] text-white rounded-lg transition-colors disabled:opacity-50">
              {saving ? 'Saving...' : editing ? 'Update' : 'Create'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <Modal isOpen={!!toDelete} onClose={() => setToDelete(null)} title="Delete Product" size="sm">
        <div className="p-1">
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
            Are you sure you want to delete <strong>{toDelete?.name}</strong>? This cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <button onClick={() => setToDelete(null)} className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300">
              Cancel
            </button>
            <button onClick={handleDelete} disabled={deleting} className="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors disabled:opacity-50">
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </Modal>
    </Layout>
  )
}
