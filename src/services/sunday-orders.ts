import { apiService } from './api'
import type {
  SoProduct,
  SoProductWithStock,
  SoWeeklyOrder,
  SoCustomerOrder,
  SoCustomer,
  SoDebt,
  SoGiveaway,
  SoExpense,
  SoDashboardStats,
} from '@/types/sunday-orders'

interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

interface ApiRes<T> {
  success: boolean
  data: T
  message?: string
}

// ── Products ──

export async function getSoProducts(params?: Record<string, any>) {
  const res = await apiService.get<ApiRes<PaginatedResponse<SoProduct>>>('/sunday-orders/products', { params })
  return res.data
}

export async function getSoProductsWithStock() {
  const res = await apiService.get<ApiRes<SoProductWithStock[]>>('/sunday-orders/products/with-stock')
  return res.data
}

export async function createSoProduct(data: Partial<SoProduct>) {
  const res = await apiService.post<ApiRes<SoProduct>>('/sunday-orders/products', data)
  return res.data
}

export async function updateSoProduct(id: string, data: Partial<SoProduct>) {
  const res = await apiService.patch<ApiRes<SoProduct>>(`/sunday-orders/products/${id}`, data)
  return res.data
}

export async function deleteSoProduct(id: string) {
  await apiService.delete(`/sunday-orders/products/${id}`)
}

// ── Weekly Orders ──

export async function getWeeklyOrders(params?: Record<string, any>) {
  const res = await apiService.get<ApiRes<PaginatedResponse<SoWeeklyOrder>>>('/sunday-orders/weekly-orders', { params })
  return res.data
}

export async function createWeeklyOrder(data: Partial<SoWeeklyOrder>) {
  const res = await apiService.post<ApiRes<SoWeeklyOrder>>('/sunday-orders/weekly-orders', data)
  return res.data
}

export async function getWeeklyOrder(id: string) {
  const res = await apiService.get<ApiRes<SoWeeklyOrder>>(`/sunday-orders/weekly-orders/${id}`)
  return res.data
}

export async function updateWeeklyOrder(id: string, data: Partial<SoWeeklyOrder>) {
  const res = await apiService.patch<ApiRes<SoWeeklyOrder>>(`/sunday-orders/weekly-orders/${id}`, data)
  return res.data
}

export async function deleteWeeklyOrder(id: string) {
  await apiService.delete(`/sunday-orders/weekly-orders/${id}`)
}

export async function getCurrentWeekOrder() {
  const res = await apiService.get<ApiRes<SoWeeklyOrder>>('/sunday-orders/weekly-orders/current')
  return res.data
}

export async function copyFromPrevious() {
  const res = await apiService.post<ApiRes<SoWeeklyOrder>>('/sunday-orders/weekly-orders/copy-previous')
  return res.data
}

export async function enterSales(orderId: string, salesEntries: Array<{ itemId: string; quantitySold: number; actualSellPrice: number; notes?: string }>) {
  const res = await apiService.post<ApiRes<SoWeeklyOrder>>(`/sunday-orders/weekly-orders/${orderId}/sales`, { salesEntries })
  return res.data
}

export async function getSalesSummary(orderId: string) {
  const res = await apiService.get<ApiRes<any>>(`/sunday-orders/weekly-orders/${orderId}/sales-summary`)
  return res.data
}

// ── Customer Orders ──

export async function getCustomerOrders(params?: Record<string, any>) {
  const res = await apiService.get<ApiRes<PaginatedResponse<SoCustomerOrder>>>('/sunday-orders/customer-orders', { params })
  return res.data
}

export async function createCustomerOrder(data: Partial<SoCustomerOrder>) {
  const res = await apiService.post<ApiRes<SoCustomerOrder>>('/sunday-orders/customer-orders', data)
  return res.data
}

export async function getCustomerOrder(id: string) {
  const res = await apiService.get<ApiRes<SoCustomerOrder>>(`/sunday-orders/customer-orders/${id}`)
  return res.data
}

export async function updateCustomerOrderStatus(id: string, status: string) {
  const res = await apiService.patch<ApiRes<SoCustomerOrder>>(`/sunday-orders/customer-orders/${id}/status`, { status })
  return res.data
}

export async function getStatusCounts() {
  const res = await apiService.get<ApiRes<Record<string, number>>>('/sunday-orders/customer-orders/status-counts')
  return res.data
}

export async function getDailySummary() {
  const res = await apiService.get<ApiRes<any>>('/sunday-orders/customer-orders/daily-summary')
  return res.data
}

// ── Customers ──

export async function getSoCustomers(params?: Record<string, any>) {
  const res = await apiService.get<ApiRes<PaginatedResponse<SoCustomer>>>('/sunday-orders/customers', { params })
  return res.data
}

export async function createSoCustomer(data: Partial<SoCustomer>) {
  const res = await apiService.post<ApiRes<SoCustomer>>('/sunday-orders/customers', data)
  return res.data
}

export async function updateSoCustomer(id: string, data: Partial<SoCustomer>) {
  const res = await apiService.patch<ApiRes<SoCustomer>>(`/sunday-orders/customers/${id}`, data)
  return res.data
}

export async function deleteSoCustomer(id: string) {
  await apiService.delete(`/sunday-orders/customers/${id}`)
}

export async function getCustomerDebts(id: string) {
  const res = await apiService.get<ApiRes<SoDebt[]>>(`/sunday-orders/customers/${id}/debts`)
  return res.data
}

// ── Debts ──

export async function getSoDebts(params?: Record<string, any>) {
  const res = await apiService.get<ApiRes<PaginatedResponse<SoDebt>>>('/sunday-orders/debts', { params })
  return res.data
}

export async function createSoDebt(data: Partial<SoDebt>) {
  const res = await apiService.post<ApiRes<SoDebt>>('/sunday-orders/debts', data)
  return res.data
}

export async function updateSoDebt(id: string, data: Partial<SoDebt>) {
  const res = await apiService.patch<ApiRes<SoDebt>>(`/sunday-orders/debts/${id}`, data)
  return res.data
}

export async function deleteSoDebt(id: string) {
  await apiService.delete(`/sunday-orders/debts/${id}`)
}

export async function getOutstandingDebts() {
  const res = await apiService.get<ApiRes<SoDebt[]>>('/sunday-orders/debts/outstanding')
  return res.data
}

export async function getDebtSummary() {
  const res = await apiService.get<ApiRes<{ totalOutstanding: number; totalPaid: number; countByStatus: Record<string, number> }>>('/sunday-orders/debts/summary')
  return res.data
}

export async function makeDebtPayment(id: string, data: { amount: number; notes?: string }) {
  const res = await apiService.post<ApiRes<SoDebt>>(`/sunday-orders/debts/${id}/payment`, data)
  return res.data
}

// ── Giveaways ──

export async function getSoGiveaways(params?: Record<string, any>) {
  const res = await apiService.get<ApiRes<PaginatedResponse<SoGiveaway>>>('/sunday-orders/giveaways', { params })
  return res.data
}

export async function createSoGiveaway(data: Partial<SoGiveaway>) {
  const res = await apiService.post<ApiRes<SoGiveaway>>('/sunday-orders/giveaways', data)
  return res.data
}

export async function updateSoGiveaway(id: string, data: Partial<SoGiveaway>) {
  const res = await apiService.patch<ApiRes<SoGiveaway>>(`/sunday-orders/giveaways/${id}`, data)
  return res.data
}

export async function deleteSoGiveaway(id: string) {
  await apiService.delete(`/sunday-orders/giveaways/${id}`)
}

export async function getGiveawaysByOrder(orderId: string) {
  const res = await apiService.get<ApiRes<SoGiveaway[]>>(`/sunday-orders/giveaways/by-order/${orderId}`)
  return res.data
}

// ── Expenses ──

export async function getSoExpenses(params?: Record<string, any>) {
  const res = await apiService.get<ApiRes<PaginatedResponse<SoExpense>>>('/sunday-orders/expenses', { params })
  return res.data
}

export async function createSoExpense(data: Partial<SoExpense>) {
  const res = await apiService.post<ApiRes<SoExpense>>('/sunday-orders/expenses', data)
  return res.data
}

export async function updateSoExpense(id: string, data: Partial<SoExpense>) {
  const res = await apiService.patch<ApiRes<SoExpense>>(`/sunday-orders/expenses/${id}`, data)
  return res.data
}

export async function deleteSoExpense(id: string) {
  await apiService.delete(`/sunday-orders/expenses/${id}`)
}

export async function getExpensesByOrder(orderId: string) {
  const res = await apiService.get<ApiRes<SoExpense[]>>(`/sunday-orders/expenses/by-order/${orderId}`)
  return res.data
}

export async function getExpenseCategories() {
  const res = await apiService.get<ApiRes<Array<{ value: string; label: string }>>>('/sunday-orders/expenses/categories')
  return res.data
}

// ── Dashboard ──

export async function getSoDashboardStats() {
  const res = await apiService.get<ApiRes<SoDashboardStats>>('/sunday-orders/dashboard')
  return res.data
}
