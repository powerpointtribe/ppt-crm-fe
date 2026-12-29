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
} from '@/types/green-carpet'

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
  const res = await apiService.get<ApiRes<PaginatedResponse<SoProduct>>>('/green-carpet/products', { params })
  return res.data
}

export async function getSoProductsWithStock() {
  const res = await apiService.get<ApiRes<SoProductWithStock[]>>('/green-carpet/products/with-stock')
  return res.data
}

export async function createSoProduct(data: Partial<SoProduct>) {
  const res = await apiService.post<ApiRes<SoProduct>>('/green-carpet/products', data)
  return res.data
}

export async function updateSoProduct(id: string, data: Partial<SoProduct>) {
  const res = await apiService.patch<ApiRes<SoProduct>>(`/green-carpet/products/${id}`, data)
  return res.data
}

export async function deleteSoProduct(id: string) {
  await apiService.delete(`/green-carpet/products/${id}`)
}

// ── Weekly Orders ──

export async function getWeeklyOrders(params?: Record<string, any>) {
  const res = await apiService.get<ApiRes<PaginatedResponse<SoWeeklyOrder>>>('/green-carpet/weekly-orders', { params })
  return res.data
}

export async function createWeeklyOrder(data: Partial<SoWeeklyOrder>) {
  const res = await apiService.post<ApiRes<SoWeeklyOrder>>('/green-carpet/weekly-orders', data)
  return res.data
}

export async function getWeeklyOrder(id: string) {
  const res = await apiService.get<ApiRes<SoWeeklyOrder>>(`/green-carpet/weekly-orders/${id}`)
  return res.data
}

export async function updateWeeklyOrder(id: string, data: Partial<SoWeeklyOrder>) {
  const res = await apiService.patch<ApiRes<SoWeeklyOrder>>(`/green-carpet/weekly-orders/${id}`, data)
  return res.data
}

export async function deleteWeeklyOrder(id: string) {
  await apiService.delete(`/green-carpet/weekly-orders/${id}`)
}

export async function getCurrentWeekOrder() {
  const res = await apiService.get<ApiRes<SoWeeklyOrder>>('/green-carpet/weekly-orders/current')
  return res.data
}

export async function copyFromPrevious() {
  const res = await apiService.post<ApiRes<SoWeeklyOrder>>('/green-carpet/weekly-orders/copy-from-previous')
  return res.data
}

export async function enterSales(orderId: string, salesEntries: Array<{ itemId: string; quantitySold: number; actualSellPrice: number; notes?: string }>) {
  const res = await apiService.post<ApiRes<SoWeeklyOrder>>(`/green-carpet/weekly-orders/${orderId}/enter-sales`, { salesEntries })
  return res.data
}

export async function getSalesSummary(orderId: string) {
  const res = await apiService.get<ApiRes<any>>(`/green-carpet/weekly-orders/${orderId}/sales-summary`)
  return res.data
}

// ── Customer Orders ──

export async function getCustomerOrders(params?: Record<string, any>) {
  const res = await apiService.get<ApiRes<PaginatedResponse<SoCustomerOrder>>>('/green-carpet/customer-orders', { params })
  return res.data
}

export async function createCustomerOrder(data: Partial<SoCustomerOrder>) {
  const res = await apiService.post<ApiRes<SoCustomerOrder>>('/green-carpet/customer-orders', data)
  return res.data
}

export async function getCustomerOrder(id: string) {
  const res = await apiService.get<ApiRes<SoCustomerOrder>>(`/green-carpet/customer-orders/${id}`)
  return res.data
}

export async function updateCustomerOrderStatus(id: string, status: string) {
  const res = await apiService.patch<ApiRes<SoCustomerOrder>>(`/green-carpet/customer-orders/${id}/update-status`, { status })
  return res.data
}

export async function getStatusCounts() {
  const res = await apiService.get<ApiRes<Record<string, number>>>('/green-carpet/customer-orders/status-counts')
  return res.data
}

export async function getDailySummary() {
  const res = await apiService.get<ApiRes<any>>('/green-carpet/customer-orders/daily-summary')
  return res.data
}

// ── Customers ──

export async function getSoCustomers(params?: Record<string, any>) {
  const res = await apiService.get<ApiRes<PaginatedResponse<SoCustomer>>>('/green-carpet/customers', { params })
  return res.data
}

export async function createSoCustomer(data: Partial<SoCustomer>) {
  const res = await apiService.post<ApiRes<SoCustomer>>('/green-carpet/customers', data)
  return res.data
}

export async function updateSoCustomer(id: string, data: Partial<SoCustomer>) {
  const res = await apiService.patch<ApiRes<SoCustomer>>(`/green-carpet/customers/${id}`, data)
  return res.data
}

export async function deleteSoCustomer(id: string) {
  await apiService.delete(`/green-carpet/customers/${id}`)
}

export async function getCustomerDebts(id: string) {
  const res = await apiService.get<ApiRes<SoDebt[]>>(`/green-carpet/customers/${id}/debts`)
  return res.data
}

// ── Debts ──

export async function getSoDebts(params?: Record<string, any>) {
  const res = await apiService.get<ApiRes<PaginatedResponse<SoDebt>>>('/green-carpet/debts', { params })
  return res.data
}

export async function createSoDebt(data: Partial<SoDebt>) {
  const res = await apiService.post<ApiRes<SoDebt>>('/green-carpet/debts', data)
  return res.data
}

export async function updateSoDebt(id: string, data: Partial<SoDebt>) {
  const res = await apiService.patch<ApiRes<SoDebt>>(`/green-carpet/debts/${id}`, data)
  return res.data
}

export async function deleteSoDebt(id: string) {
  await apiService.delete(`/green-carpet/debts/${id}`)
}

export async function getOutstandingDebts() {
  const res = await apiService.get<ApiRes<SoDebt[]>>('/green-carpet/debts/outstanding')
  return res.data
}

export async function getDebtSummary() {
  const res = await apiService.get<ApiRes<{ totalOutstanding: number; totalPaid: number; countByStatus: Record<string, number> }>>('/green-carpet/debts/summary')
  return res.data
}

export async function makeDebtPayment(id: string, data: { amount: number; notes?: string }) {
  const res = await apiService.post<ApiRes<SoDebt>>(`/green-carpet/debts/${id}/make-payment`, data)
  return res.data
}

// ── Giveaways ──

export async function getSoGiveaways(params?: Record<string, any>) {
  const res = await apiService.get<ApiRes<PaginatedResponse<SoGiveaway>>>('/green-carpet/giveaways', { params })
  return res.data
}

export async function createSoGiveaway(data: Partial<SoGiveaway>) {
  const res = await apiService.post<ApiRes<SoGiveaway>>('/green-carpet/giveaways', data)
  return res.data
}

export async function updateSoGiveaway(id: string, data: Partial<SoGiveaway>) {
  const res = await apiService.patch<ApiRes<SoGiveaway>>(`/green-carpet/giveaways/${id}`, data)
  return res.data
}

export async function deleteSoGiveaway(id: string) {
  await apiService.delete(`/green-carpet/giveaways/${id}`)
}

export async function getGiveawaysByOrder(orderId: string) {
  const res = await apiService.get<ApiRes<SoGiveaway[]>>(`/green-carpet/giveaways/by-order/${orderId}`)
  return res.data
}

// ── Expenses ──

export async function getSoExpenses(params?: Record<string, any>) {
  const res = await apiService.get<ApiRes<PaginatedResponse<SoExpense>>>('/green-carpet/expenses', { params })
  return res.data
}

export async function createSoExpense(data: Partial<SoExpense>) {
  const res = await apiService.post<ApiRes<SoExpense>>('/green-carpet/expenses', data)
  return res.data
}

export async function updateSoExpense(id: string, data: Partial<SoExpense>) {
  const res = await apiService.patch<ApiRes<SoExpense>>(`/green-carpet/expenses/${id}`, data)
  return res.data
}

export async function deleteSoExpense(id: string) {
  await apiService.delete(`/green-carpet/expenses/${id}`)
}

export async function getExpensesByOrder(orderId: string) {
  const res = await apiService.get<ApiRes<SoExpense[]>>(`/green-carpet/expenses/by-order/${orderId}`)
  return res.data
}

export async function getExpenseCategories() {
  const res = await apiService.get<ApiRes<Array<{ value: string; label: string }>>>('/green-carpet/expenses/categories')
  return res.data
}

// ── Dashboard ──

export async function getSoDashboardStats() {
  const res = await apiService.get<ApiRes<SoDashboardStats>>('/green-carpet/dashboard/stats')
  return res.data
}
