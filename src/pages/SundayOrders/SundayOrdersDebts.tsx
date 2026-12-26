import { useState, useEffect } from 'react'
import { Plus, Search, Banknote, CreditCard } from 'lucide-react'
import Layout from '@/components/Layout'
import Modal from '@/components/ui/Modal'
import { getSoDebts, createSoDebt, getDebtSummary, makeDebtPayment, getSoCustomers } from '@/services/sunday-orders'
import { showToast } from '@/utils/toast'
import type { SoDebt, SoCustomer } from '@/types/sunday-orders'

const naira = (v: number) => `\u20A6${v.toLocaleString()}`
const fmtDate = (d: string) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'

function statusBadge(s: string) {
  const map: Record<string, string> = {
    outstanding: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    partial: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
    paid: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  }
  return map[s] || 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
}

export default function SundayOrdersDebts() {
  const [debts, setDebts] = useState<SoDebt[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [summary, setSummary] = useState<{ totalOutstanding: number; totalPaid: number; countByStatus: Record<string, number> } | null>(null)

  const [showCreate, setShowCreate] = useState(false)
  const [customers, setCustomers] = useState<SoCustomer[]>([])
  const [createForm, setCreateForm] = useState({ customer: '', customerName: '', amount: '', description: '', notes: '' })
  const [saving, setSaving] = useState(false)

  const [paymentDebt, setPaymentDebt] = useState<SoDebt | null>(null)
  const [paymentAmount, setPaymentAmount] = useState('')
  const [paymentNotes, setPaymentNotes] = useState('')
  const [savingPayment, setSavingPayment] = useState(false)

  const limit = 20

  const load = async (p = page) => {
    try {
      setLoading(true)
      const params: Record<string, any> = { page: p, limit }
      if (search.trim()) params.search = search.trim()
      if (statusFilter) params.status = statusFilter
      const [res, sum] = await Promise.all([
        getSoDebts(params),
        getDebtSummary(),
      ])
      setDebts(res.data)
      setTotal(res.total)
      setSummary(sum)
    } catch {
      showToast.error('Failed to load debts')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [page, statusFilter])

  const handleSearch = () => { setPage(1); load(1) }

  const openCreate = async () => {
    setCreateForm({ customer: '', customerName: '', amount: '', description: '', notes: '' })
    setShowCreate(true)
    try {
      const res = await getSoCustomers({ limit: 100 })
      setCustomers(res.data)
    } catch {
      showToast.error('Failed to load customers')
    }
  }

  const handleCreate = async () => {
    if (!createForm.customer) { showToast.error('Select a customer'); return }
    const amount = parseFloat(createForm.amount)
    if (isNaN(amount) || amount <= 0) { showToast.error('Valid amount is required'); return }
    if (!createForm.description.trim()) { showToast.error('Description is required'); return }

    try {
      setSaving(true)
      await createSoDebt({
        customer: createForm.customer,
        customerName: createForm.customerName,
        amount,
        description: createForm.description.trim(),
        notes: createForm.notes.trim() || undefined,
      })
      showToast.success('Debt created')
      setShowCreate(false)
      load()
    } catch {
      showToast.error('Failed to create debt')
    } finally {
      setSaving(false)
    }
  }

  const openPayment = (d: SoDebt) => {
    setPaymentDebt(d)
    setPaymentAmount('')
    setPaymentNotes('')
  }

  const handlePayment = async () => {
    if (!paymentDebt) return
    const amount = parseFloat(paymentAmount)
    if (isNaN(amount) || amount <= 0) { showToast.error('Valid amount is required'); return }

    try {
      setSavingPayment(true)
      await makeDebtPayment(paymentDebt._id, { amount, notes: paymentNotes.trim() || undefined })
      showToast.success('Payment recorded')
      setPaymentDebt(null)
      load()
    } catch {
      showToast.error('Failed to record payment')
    } finally {
      setSavingPayment(false)
    }
  }

  const totalPages = Math.ceil(total / limit)

  return (
    <Layout title="Debts" subtitle="Sunday Orders">
      <div className="space-y-4">
        {/* Summary Cards */}
        {summary && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-red-50 dark:bg-red-900/20 flex items-center justify-center">
                  <Banknote className="w-5 h-5 text-red-600 dark:text-red-400" />
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Total Outstanding</p>
                  <p className="text-lg font-bold text-gray-900 dark:text-white">{naira(summary.totalOutstanding)}</p>
                </div>
              </div>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-50 dark:bg-green-900/20 flex items-center justify-center">
                  <CreditCard className="w-5 h-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Total Paid</p>
                  <p className="text-lg font-bold text-gray-900 dark:text-white">{naira(summary.totalPaid)}</p>
                </div>
              </div>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-4">
              <div className="flex items-center gap-2 flex-wrap">
                {Object.entries(summary.countByStatus).map(([status, count]) => (
                  <span key={status} className={`px-2 py-1 text-xs font-medium rounded-full capitalize ${statusBadge(status)}`}>
                    {status}: {count}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap gap-2">
          {['', 'outstanding', 'partial', 'paid'].map((s) => (
            <button
              key={s}
              onClick={() => { setStatusFilter(s); setPage(1) }}
              className={`px-3 py-1 text-xs rounded-full border transition-colors capitalize ${statusFilter === s ? 'bg-[#13A89E] text-white border-[#13A89E]' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
            >
              {s || 'All'}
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
                placeholder="Search debts..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent"
              />
            </div>
          </div>
          <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 bg-[#13A89E] hover:bg-[#0F8C83] text-white text-sm font-medium rounded-lg transition-colors">
            <Plus className="w-4 h-4" /> New Debt
          </button>
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                  <th className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Customer</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Description</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Amount</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Paid</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Outstanding</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Status</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Date</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 8 }).map((_, j) => (
                        <td key={j} className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" /></td>
                      ))}
                    </tr>
                  ))
                ) : debts.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-gray-500 dark:text-gray-400">
                      <Banknote className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      <p>No debts found</p>
                    </td>
                  </tr>
                ) : (
                  debts.map((d) => (
                    <tr key={d._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                      <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{d.customerName}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-300 max-w-[200px] truncate">{d.description}</td>
                      <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-300">{naira(d.amount)}</td>
                      <td className="px-4 py-3 text-right text-green-600 dark:text-green-400">{naira(d.amountPaid)}</td>
                      <td className="px-4 py-3 text-right font-medium text-gray-900 dark:text-white">{naira(d.outstandingAmount)}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-block px-2 py-0.5 text-xs font-medium rounded-full capitalize ${statusBadge(d.status)}`}>{d.status}</span>
                      </td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{fmtDate(d.dateCreated)}</td>
                      <td className="px-4 py-3 text-right">
                        {d.status !== 'paid' && (
                          <button
                            onClick={() => openPayment(d)}
                            className="px-3 py-1 text-xs bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors font-medium"
                          >
                            Record Payment
                          </button>
                        )}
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

      {/* Create Debt Modal */}
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="New Debt">
        <div className="space-y-4 p-1">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Customer</label>
            <select
              value={createForm.customer}
              onChange={(e) => {
                const c = customers.find((cust) => cust._id === e.target.value)
                setCreateForm({ ...createForm, customer: e.target.value, customerName: c?.name || '' })
              }}
              className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent"
            >
              <option value="">Select customer...</option>
              {customers.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Amount</label>
            <input type="number" value={createForm.amount} onChange={(e) => setCreateForm({ ...createForm, amount: e.target.value })} min={0} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent" placeholder="0" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
            <input type="text" value={createForm.description} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent" placeholder="What is this debt for?" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
            <textarea value={createForm.notes} onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })} rows={2} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent resize-none" placeholder="Optional" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300">Cancel</button>
            <button onClick={handleCreate} disabled={saving} className="px-4 py-2 text-sm bg-[#13A89E] hover:bg-[#0F8C83] text-white rounded-lg transition-colors disabled:opacity-50">
              {saving ? 'Creating...' : 'Create Debt'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Payment Modal */}
      <Modal isOpen={!!paymentDebt} onClose={() => setPaymentDebt(null)} title="Record Payment" size="sm">
        {paymentDebt && (
          <div className="space-y-4 p-1">
            <div className="text-sm text-gray-600 dark:text-gray-400">
              <p>Customer: <strong className="text-gray-900 dark:text-white">{paymentDebt.customerName}</strong></p>
              <p>Outstanding: <strong className="text-gray-900 dark:text-white">{naira(paymentDebt.outstandingAmount)}</strong></p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Payment Amount</label>
              <input type="number" value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)} max={paymentDebt.outstandingAmount} min={0} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent" placeholder="0" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
              <input type="text" value={paymentNotes} onChange={(e) => setPaymentNotes(e.target.value)} className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent" placeholder="Optional" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setPaymentDebt(null)} className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300">Cancel</button>
              <button onClick={handlePayment} disabled={savingPayment} className="px-4 py-2 text-sm bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors disabled:opacity-50">
                {savingPayment ? 'Recording...' : 'Record Payment'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  )
}
