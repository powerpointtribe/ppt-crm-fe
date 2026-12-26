import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, DollarSign, CreditCard, AlertCircle, TrendingUp,
  BarChart3, Edit, Gift, Receipt, Banknote,
} from 'lucide-react'
import Layout from '@/components/Layout'
import Modal from '@/components/ui/Modal'
import { getWeeklyOrder, updateWeeklyOrder, enterSales } from '@/services/sunday-orders'
import { showToast } from '@/utils/toast'
import type { SoWeeklyOrder } from '@/types/sunday-orders'

const naira = (v: number) => `\u20A6${v.toLocaleString()}`
const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

function StatCard({ label, value, icon: Icon, color, bg }: { label: string; value: string; icon: any; color: string; bg: string }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-4">
      <div className="flex items-center gap-3">
        <div className={`w-9 h-9 rounded-lg ${bg} flex items-center justify-center`}>
          <Icon className={`w-4 h-4 ${color}`} />
        </div>
        <div className="min-w-0">
          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{label}</p>
          <p className="text-base font-bold text-gray-900 dark:text-white truncate">{value}</p>
        </div>
      </div>
    </div>
  )
}

interface SalesFormEntry {
  itemId: string
  productName: string
  quantity: number
  quantitySold: string
  actualSellPrice: string
  notes: string
}

export default function SundayOrdersWeeklyOrderDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [order, setOrder] = useState<SoWeeklyOrder | null>(null)
  const [loading, setLoading] = useState(true)

  const [cashReceived, setCashReceived] = useState('')
  const [transferReceived, setTransferReceived] = useState('')
  const [savingPayment, setSavingPayment] = useState(false)

  const [showSalesModal, setShowSalesModal] = useState(false)
  const [salesForm, setSalesForm] = useState<SalesFormEntry[]>([])
  const [savingSales, setSavingSales] = useState(false)

  const load = async () => {
    if (!id) return
    try {
      setLoading(true)
      const data = await getWeeklyOrder(id)
      setOrder(data)
      setCashReceived(String(data.cashReceived || 0))
      setTransferReceived(String(data.transferReceived || 0))
    } catch {
      showToast.error('Failed to load order')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [id])

  const handleUpdatePayment = async () => {
    if (!id) return
    try {
      setSavingPayment(true)
      await updateWeeklyOrder(id, {
        cashReceived: parseFloat(cashReceived) || 0,
        transferReceived: parseFloat(transferReceived) || 0,
      })
      showToast.success('Payment updated')
      load()
    } catch {
      showToast.error('Failed to update payment')
    } finally {
      setSavingPayment(false)
    }
  }

  const openSalesModal = () => {
    if (!order) return
    setSalesForm(
      order.items.map((item) => ({
        itemId: item._id,
        productName: item.productName,
        quantity: item.quantity,
        quantitySold: item.sales ? String(item.sales.quantitySold) : '',
        actualSellPrice: item.sales ? String(item.sales.actualSellPrice) : String(item.sellPrice),
        notes: item.sales?.notes || '',
      }))
    )
    setShowSalesModal(true)
  }

  const handleSaveSales = async () => {
    if (!id) return
    const entries = salesForm.map((s) => ({
      itemId: s.itemId,
      quantitySold: parseInt(s.quantitySold) || 0,
      actualSellPrice: parseFloat(s.actualSellPrice) || 0,
      notes: s.notes || undefined,
    }))
    try {
      setSavingSales(true)
      await enterSales(id, entries)
      showToast.success('Sales data saved')
      setShowSalesModal(false)
      load()
    } catch {
      showToast.error('Failed to save sales data')
    } finally {
      setSavingSales(false)
    }
  }

  if (loading) {
    return (
      <Layout title="Weekly Order">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 bg-gray-200 dark:bg-gray-700 rounded" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-24 bg-gray-200 dark:bg-gray-700 rounded-xl" />)}
          </div>
          <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded-xl" />
        </div>
      </Layout>
    )
  }

  if (!order) {
    return (
      <Layout title="Weekly Order">
        <div className="text-center py-16">
          <p className="text-gray-500 dark:text-gray-400">Order not found</p>
          <button onClick={() => navigate('/sunday-orders/weekly-orders')} className="mt-4 text-sm text-[#13A89E] hover:underline">Back to orders</button>
        </div>
      </Layout>
    )
  }

  return (
    <Layout title={`Order - ${fmtDate(order.date)}`} subtitle="Sunday Orders">
      <div className="space-y-6">
        {/* Back link */}
        <button onClick={() => navigate('/sunday-orders/weekly-orders')} className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-[#13A89E] transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to weekly orders
        </button>

        {/* Financial Summary */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          <StatCard label="Revenue" value={naira(order.hasSalesData ? order.actualTotalRevenue : order.totalRevenue)} icon={TrendingUp} color="text-green-600 dark:text-green-400" bg="bg-green-50 dark:bg-green-900/20" />
          <StatCard label="Payments Received" value={naira(order.totalPaymentsReceived)} icon={CreditCard} color="text-blue-600 dark:text-blue-400" bg="bg-blue-50 dark:bg-blue-900/20" />
          <StatCard label="Outstanding Debt" value={naira(order.totalDebt)} icon={AlertCircle} color="text-red-600 dark:text-red-400" bg="bg-red-50 dark:bg-red-900/20" />
          <StatCard label="Costs" value={naira(order.hasSalesData ? order.actualTotalCost : order.totalCost)} icon={DollarSign} color="text-orange-600 dark:text-orange-400" bg="bg-orange-50 dark:bg-orange-900/20" />
          <StatCard label="Net Profit" value={naira(order.trueNetProfit)} icon={BarChart3} color="text-purple-600 dark:text-purple-400" bg="bg-purple-50 dark:bg-purple-900/20" />
        </div>

        {/* Payment Tracking */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-5">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Payment Tracking</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Cash Received</label>
              <input
                type="number"
                value={cashReceived}
                onChange={(e) => setCashReceived(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent"
                min={0}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Transfer Received</label>
              <input
                type="number"
                value={transferReceived}
                onChange={(e) => setTransferReceived(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#13A89E] focus:border-transparent"
                min={0}
              />
            </div>
            <button
              onClick={handleUpdatePayment}
              disabled={savingPayment}
              className="px-4 py-2 text-sm bg-[#13A89E] hover:bg-[#0F8C83] text-white rounded-lg transition-colors disabled:opacity-50"
            >
              {savingPayment ? 'Saving...' : 'Update Payment'}
            </button>
          </div>
        </div>

        {/* Items Table */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700">
          <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 dark:border-gray-700">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Order Items</h3>
            <button onClick={openSalesModal} className="flex items-center gap-2 px-3 py-1.5 text-xs bg-[#13A89E] hover:bg-[#0F8C83] text-white rounded-lg transition-colors font-medium">
              <Edit className="w-3 h-3" /> Enter Sales Data
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                  <th className="text-left px-4 py-2.5 font-medium text-gray-500 dark:text-gray-400">Product</th>
                  <th className="text-center px-4 py-2.5 font-medium text-gray-500 dark:text-gray-400">Qty</th>
                  <th className="text-right px-4 py-2.5 font-medium text-gray-500 dark:text-gray-400">Cost</th>
                  <th className="text-right px-4 py-2.5 font-medium text-gray-500 dark:text-gray-400">Sell</th>
                  <th className="text-right px-4 py-2.5 font-medium text-gray-500 dark:text-gray-400">Planned Rev.</th>
                  <th className="text-center px-4 py-2.5 font-medium text-gray-500 dark:text-gray-400">Sold</th>
                  <th className="text-right px-4 py-2.5 font-medium text-gray-500 dark:text-gray-400">Actual Rev.</th>
                  <th className="text-right px-4 py-2.5 font-medium text-gray-500 dark:text-gray-400">Actual Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {order.items.map((item) => (
                  <tr key={item._id}>
                    <td className="px-4 py-2.5 font-medium text-gray-900 dark:text-white">{item.productName}</td>
                    <td className="px-4 py-2.5 text-center text-gray-600 dark:text-gray-300">{item.quantity}</td>
                    <td className="px-4 py-2.5 text-right text-gray-600 dark:text-gray-300">{naira(item.costPrice)}</td>
                    <td className="px-4 py-2.5 text-right text-gray-600 dark:text-gray-300">{naira(item.sellPrice)}</td>
                    <td className="px-4 py-2.5 text-right text-gray-600 dark:text-gray-300">{naira(item.totalRevenue)}</td>
                    <td className="px-4 py-2.5 text-center">
                      {item.hasSales && item.sales ? (
                        <span className="text-gray-900 dark:text-white font-medium">{item.sales.quantitySold}</span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {item.hasSales && item.sales ? (
                        <span className="text-gray-900 dark:text-white font-medium">{naira(item.sales.totalRevenue)}</span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {item.hasSales && item.sales ? (
                        <span className={item.sales.actualProfit >= 0 ? 'text-green-600 dark:text-green-400 font-medium' : 'text-red-600 dark:text-red-400 font-medium'}>
                          {naira(item.sales.actualProfit)}
                        </span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Giveaways */}
        {order.giveaways && order.giveaways.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-2 px-5 py-3 border-b border-gray-100 dark:border-gray-700">
              <Gift className="w-4 h-4 text-pink-500" />
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Giveaways</h3>
              <span className="ml-auto text-xs text-gray-500 dark:text-gray-400">Total: {naira(order.totalGiveawayCost)}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                    <th className="text-left px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Product</th>
                    <th className="text-center px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Qty</th>
                    <th className="text-left px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Recipient</th>
                    <th className="text-right px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {order.giveaways.map((g) => (
                    <tr key={g._id}>
                      <td className="px-4 py-2 text-gray-900 dark:text-white">{g.productName}</td>
                      <td className="px-4 py-2 text-center text-gray-600 dark:text-gray-300">{g.quantity}</td>
                      <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{g.recipient}</td>
                      <td className="px-4 py-2 text-right text-gray-600 dark:text-gray-300">{naira(g.totalCost)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Expenses */}
        {order.expenses && order.expenses.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-2 px-5 py-3 border-b border-gray-100 dark:border-gray-700">
              <Receipt className="w-4 h-4 text-orange-500" />
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Expenses</h3>
              <span className="ml-auto text-xs text-gray-500 dark:text-gray-400">Total: {naira(order.totalExpenses)}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                    <th className="text-left px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Category</th>
                    <th className="text-left px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Description</th>
                    <th className="text-right px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {order.expenses.map((e) => (
                    <tr key={e._id}>
                      <td className="px-4 py-2 text-gray-900 dark:text-white">{e.categoryDisplay}</td>
                      <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{e.description}</td>
                      <td className="px-4 py-2 text-right text-gray-600 dark:text-gray-300">{naira(e.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Debts */}
        {order.debts && order.debts.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-2 px-5 py-3 border-b border-gray-100 dark:border-gray-700">
              <Banknote className="w-4 h-4 text-red-500" />
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Debts</h3>
              <span className="ml-auto text-xs text-gray-500 dark:text-gray-400">Total: {naira(order.totalDebt)}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                    <th className="text-left px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Customer</th>
                    <th className="text-right px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Amount</th>
                    <th className="text-right px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Paid</th>
                    <th className="text-right px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Outstanding</th>
                    <th className="text-center px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {order.debts.map((d) => (
                    <tr key={d._id}>
                      <td className="px-4 py-2 text-gray-900 dark:text-white">{d.customerName}</td>
                      <td className="px-4 py-2 text-right text-gray-600 dark:text-gray-300">{naira(d.amount)}</td>
                      <td className="px-4 py-2 text-right text-gray-600 dark:text-gray-300">{naira(d.amountPaid)}</td>
                      <td className="px-4 py-2 text-right font-medium text-gray-900 dark:text-white">{naira(d.outstandingAmount)}</td>
                      <td className="px-4 py-2 text-center">
                        <span className={`inline-block px-2 py-0.5 text-xs font-medium rounded-full ${
                          d.status === 'paid' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                          d.status === 'partial' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                          'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                        }`}>
                          {d.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Sales Entry Modal */}
      <Modal isOpen={showSalesModal} onClose={() => setShowSalesModal(false)} title="Enter Sales Data" size="lg">
        <div className="space-y-4 p-1">
          <p className="text-sm text-gray-500 dark:text-gray-400">Enter the actual sales figures for each item.</p>
          <div className="space-y-3 max-h-[60vh] overflow-y-auto">
            {salesForm.map((entry, i) => (
              <div key={entry.itemId} className="p-3 bg-gray-50 dark:bg-gray-700/30 rounded-lg">
                <p className="text-sm font-medium text-gray-900 dark:text-white mb-2">{entry.productName} <span className="text-gray-400 font-normal">(ordered: {entry.quantity})</span></p>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Qty Sold</label>
                    <input
                      type="number"
                      value={entry.quantitySold}
                      onChange={(e) => {
                        const updated = [...salesForm]
                        updated[i] = { ...updated[i], quantitySold: e.target.value }
                        setSalesForm(updated)
                      }}
                      max={entry.quantity}
                      min={0}
                      className="w-full px-2 py-1.5 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Actual Price</label>
                    <input
                      type="number"
                      value={entry.actualSellPrice}
                      onChange={(e) => {
                        const updated = [...salesForm]
                        updated[i] = { ...updated[i], actualSellPrice: e.target.value }
                        setSalesForm(updated)
                      }}
                      min={0}
                      className="w-full px-2 py-1.5 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Notes</label>
                    <input
                      type="text"
                      value={entry.notes}
                      onChange={(e) => {
                        const updated = [...salesForm]
                        updated[i] = { ...updated[i], notes: e.target.value }
                        setSalesForm(updated)
                      }}
                      className="w-full px-2 py-1.5 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                      placeholder="Optional"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setShowSalesModal(false)} className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300">Cancel</button>
            <button onClick={handleSaveSales} disabled={savingSales} className="px-4 py-2 text-sm bg-[#13A89E] hover:bg-[#0F8C83] text-white rounded-lg transition-colors disabled:opacity-50">
              {savingSales ? 'Saving...' : 'Save Sales Data'}
            </button>
          </div>
        </div>
      </Modal>
    </Layout>
  )
}
