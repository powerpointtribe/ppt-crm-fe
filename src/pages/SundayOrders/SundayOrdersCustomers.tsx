import { useState, useEffect } from 'react'
import { Plus, Edit, Trash2, Search, Users, Banknote } from 'lucide-react'
import Layout from '@/components/Layout'
import Modal from '@/components/ui/Modal'
import { getSoCustomers, createSoCustomer, updateSoCustomer, deleteSoCustomer, getCustomerDebts } from '@/services/sunday-orders'
import { showToast } from '@/utils/toast'
import type { SoCustomer, SoDebt } from '@/types/sunday-orders'

const naira = (v: number) => `\u20A6${v.toLocaleString()}`
const fmtDate = (d: string) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'

interface FormState {
  name: string
  phone: string
  birthday: string
  anniversary: string
  notes: string
}

const EMPTY: FormState = { name: '', phone: '', birthday: '', anniversary: '', notes: '' }

export default function SundayOrdersCustomers() {
  const [customers, setCustomers] = useState<SoCustomer[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<SoCustomer | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY)
  const [saving, setSaving] = useState(false)

  const [toDelete, setToDelete] = useState<SoCustomer | null>(null)
  const [deleting, setDeleting] = useState(false)

  const [debtCustomer, setDebtCustomer] = useState<SoCustomer | null>(null)
  const [customerDebts, setCustomerDebts] = useState<SoDebt[]>([])
  const [loadingDebts, setLoadingDebts] = useState(false)

  const limit = 20

  const load = async (p = page, q = search) => {
    try {
      setLoading(true)
      const res = await getSoCustomers({ page: p, limit, search: q || undefined })
      setCustomers(res.data)
      setTotal(res.total)
    } catch {
      showToast.error('Failed to load customers')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [page])

  const handleSearch = () => { setPage(1); load(1, search) }

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY)
    setShowForm(true)
  }

  const openEdit = (c: SoCustomer) => {
    setEditing(c)
    setForm({
      name: c.name,
      phone: c.phone || '',
      birthday: c.birthday?.slice(0, 10) || '',
      anniversary: c.anniversary?.slice(0, 10) || '',
      notes: c.notes || '',
    })
    setShowForm(true)
  }

  const handleSave = async () => {
    if (!form.name.trim()) { showToast.error('Name is required'); return }
    try {
      setSaving(true)
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim() || undefined,
        birthday: form.birthday || undefined,
        anniversary: form.anniversary || undefined,
        notes: form.notes.trim() || undefined,
      }
      if (editing) {
        await updateSoCustomer(editing._id, payload)
        showToast.success('Customer updated')
      } else {
        await createSoCustomer(payload)
        showToast.success('Customer created')
      }
      setShowForm(false)
      load()
    } catch {
      showToast.error('Failed to save customer')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!toDelete) return
    try {
      setDeleting(true)
      await deleteSoCustomer(toDelete._id)
      showToast.success('Customer deleted')
      setToDelete(null)
      load()
    } catch {
      showToast.error('Failed to delete customer')
    } finally {
      setDeleting(false)
    }
  }

  const viewDebts = async (c: SoCustomer) => {
    setDebtCustomer(c)
    setLoadingDebts(true)
    try {
      const debts = await getCustomerDebts(c._id)
      setCustomerDebts(debts)
    } catch {
      showToast.error('Failed to load debts')
      setCustomerDebts([])
    } finally {
      setLoadingDebts(false)
    }
  }

  const totalPages = Math.ceil(total / limit)

  return (
    <Layout title="Customers" subtitle="Sunday Orders">
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search customers..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent"
              />
            </div>
          </div>
          <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 bg-[#13A89E] hover:bg-[#0F8C83] text-white text-sm font-medium rounded-lg transition-colors">
            <Plus className="w-4 h-4" /> Add Customer
          </button>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                  <th className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Name</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Phone</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Birthday</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Outstanding Debt</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 5 }).map((_, j) => (
                        <td key={j} className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" /></td>
                      ))}
                    </tr>
                  ))
                ) : customers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-12 text-gray-500 dark:text-gray-400">
                      <Users className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      <p>No customers found</p>
                    </td>
                  </tr>
                ) : (
                  customers.map((c) => (
                    <tr key={c._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                      <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{c.name}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{c.phone || '-'}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{fmtDate(c.birthday || '')}</td>
                      <td className="px-4 py-3 text-right">
                        {(c.totalDebt ?? 0) > 0 ? (
                          <button onClick={() => viewDebts(c)} className="text-red-600 dark:text-red-400 font-medium hover:underline">
                            {naira(c.totalDebt!)}
                          </button>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => viewDebts(c)} className="p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors" title="View Debts">
                            <Banknote className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                          </button>
                          <button onClick={() => openEdit(c)} className="p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors" title="Edit">
                            <Edit className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                          </button>
                          <button onClick={() => setToDelete(c)} className="p-1.5 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors" title="Delete">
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
              <span className="text-xs text-gray-500 dark:text-gray-400">Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}</span>
              <div className="flex gap-1">
                <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1 text-xs rounded-md border border-gray-200 dark:border-gray-700 disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">Prev</button>
                <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="px-3 py-1 text-xs rounded-md border border-gray-200 dark:border-gray-700 disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">Next</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create/Edit Modal */}
      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editing ? 'Edit Customer' : 'New Customer'}>
        <div className="space-y-4 p-1">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent" placeholder="Customer name" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone</label>
            <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent" placeholder="Optional" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Birthday</label>
              <input type="date" value={form.birthday} onChange={(e) => setForm({ ...form, birthday: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Anniversary</label>
              <input type="date" value={form.anniversary} onChange={(e) => setForm({ ...form, anniversary: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
            <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent resize-none" placeholder="Optional notes" />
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
      <Modal isOpen={!!toDelete} onClose={() => setToDelete(null)} title="Delete Customer" size="sm">
        <div className="p-1">
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
            Are you sure you want to delete <strong>{toDelete?.name}</strong>?
          </p>
          <div className="flex justify-end gap-2">
            <button onClick={() => setToDelete(null)} className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300">Cancel</button>
            <button onClick={handleDelete} disabled={deleting} className="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors disabled:opacity-50">
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Customer Debts Modal */}
      <Modal isOpen={!!debtCustomer} onClose={() => setDebtCustomer(null)} title={`Debts - ${debtCustomer?.name || ''}`}>
        <div className="p-1">
          {loadingDebts ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-12 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />)}
            </div>
          ) : customerDebts.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-6">No debts found for this customer</p>
          ) : (
            <div className="space-y-2">
              {customerDebts.map((d) => (
                <div key={d._id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/30 rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{d.description}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{fmtDate(d.dateCreated)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{naira(d.outstandingAmount)}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      d.status === 'paid' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                      d.status === 'partial' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                      'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                    }`}>
                      {d.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </Layout>
  )
}
