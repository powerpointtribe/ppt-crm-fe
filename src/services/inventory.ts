import { apiService } from './api'

export type ItemKind = 'consumable' | 'asset'
export type MovementType = 'receive' | 'issue' | 'return' | 'adjust' | 'write_off' | 'check'
/** The movements that change stock; a check does not. */
export type StockMove = Exclude<MovementType, 'check'>
export type StockFilter = 'low' | 'out' | 'expiring' | 'check'

export const UNITS = ['piece', 'pack', 'box', 'carton', 'bottle', 'bag', 'roll', 'set', 'litre', 'kg', 'metre'] as const
export const CONDITIONS: Record<string, string> = {
  good: 'Good',
  fair: 'Fair',
  needs_repair: 'Needs repair',
  damaged: 'Damaged',
}
export const WRITE_OFF_REASONS: Record<string, string> = {
  damaged: 'Damaged',
  expired: 'Expired',
  lost: 'Lost',
  stolen: 'Stolen',
  other: 'Other',
}
export const MOVEMENT_LABELS: Record<MovementType, string> = {
  receive: 'Received',
  issue: 'Issued',
  return: 'Returned',
  adjust: 'Counted',
  write_off: 'Written off',
  check: 'Checked',
}

export interface InventoryCategory {
  _id: string
  name: string
  description?: string
  color: string
  itemCount?: number
}

export interface InventoryItem {
  _id: string
  branch: string
  name: string
  code: string
  kind: ItemKind
  unit: string
  category?: { _id: string; name: string; color: string } | null
  quantity: number
  issuedQuantity: number
  reorderLevel: number
  unitCost: number
  location?: string
  assignedGroup?: { _id: string; name: string; type: string } | null
  supplier?: string
  purchaseDate?: string
  expiryDate?: string
  serialNumber?: string
  condition: string
  notes?: string
  status: 'active' | 'archived'
  lastCountedAt?: string
  lastCheckedAt?: string
  /** "Remind me to check this on …" — one per item. */
  checkReminder?: {
    date: string
    note?: string
    user?: { _id: string; firstName: string; lastName: string } | string
    setAt: string
  } | null
  createdAt: string
}

export interface InventoryMovement {
  _id: string
  item: { _id: string; name: string; code: string; unit: string; kind: ItemKind } | null
  type: MovementType
  quantity: number
  delta: number
  balanceAfter: number
  unitCost: number
  totalCost: number
  reason?: string
  condition?: string
  note?: string
  reference?: string
  supplier?: string
  issuedTo?: { _id: string; firstName: string; lastName: string; phone?: string } | null
  issuedToName?: string
  issuedToGroup?: { _id: string; name: string; type: string } | null
  returnable: boolean
  open: boolean
  dueDate?: string
  returnedQuantity: number
  performedBy?: { _id: string; firstName: string; lastName: string } | null
  date: string
}

export interface InventorySummary {
  items: number
  value: number
  low: number
  out: number
  expiring: number
  checksDue: number
  unitsOnLoan: number
  openLoans: number
  overdueLoans: number
  byCategory: { _id: string | null; name: string; color: string; items: number; value: number }[]
  last30Days: { received: number; spent: number; issued: number; returned: number; writtenOff: number; writtenOffValue: number }
}

export interface ItemInput {
  name: string
  kind: ItemKind
  category?: string | null
  unit?: string
  openingQuantity?: number
  reorderLevel?: number
  unitCost?: number
  location?: string
  assignedGroup?: string | null
  supplier?: string
  purchaseDate?: string
  expiryDate?: string | null
  serialNumber?: string
  condition?: string
  notes?: string
  status?: 'active' | 'archived'
}

export interface MovementInput {
  item: string
  type: MovementType
  quantity: number
  date?: string
  note?: string
  reference?: string
  unitCost?: number
  supplier?: string
  issuedTo?: string
  issuedToName?: string
  issuedToGroup?: string
  returnable?: boolean
  dueDate?: string
  issue?: string
  reason?: string
}

type Page<T> = { data: T[]; total: number; page: number; limit: number }
const data = <T,>(r: any): T => (r as any).data
const clean = (o: Record<string, any>) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '' && v !== null))

/** Who has it: the member, the group, or the name typed in. */
export const holderOf = (m: Pick<InventoryMovement, 'issuedTo' | 'issuedToGroup' | 'issuedToName'>) =>
  m.issuedTo
    ? `${m.issuedTo.firstName} ${m.issuedTo.lastName}`
    : m.issuedToGroup?.name || m.issuedToName || 'Unknown'

/** True once the reminder's day has come. */
export const checkDue = (item: Pick<InventoryItem, 'checkReminder'>) =>
  !!item.checkReminder && new Date(item.checkReminder.date).getTime() <= Date.now()

export const plural = (n: number, unit: string) => `${n.toLocaleString()} ${unit}${n === 1 || unit === 'kg' ? '' : 's'}`

export const inventoryService = {
  summary: async (branch: string) => data<InventorySummary>(await apiService.get('/inventory/summary', { params: { branch } })),

  categories: async (branch: string) => data<InventoryCategory[]>(await apiService.get('/inventory/categories', { params: { branch } })),
  createCategory: async (branch: string, body: { name: string; description?: string; color?: string }) =>
    data<InventoryCategory>(await apiService.post('/inventory/categories', body, { params: { branch } })),
  updateCategory: async (id: string, body: { name: string; description?: string; color?: string }) =>
    data<InventoryCategory>(await apiService.patch(`/inventory/categories/${id}`, body)),
  removeCategory: async (id: string) => apiService.delete(`/inventory/categories/${id}`),

  items: async (
    branch: string,
    params: { search?: string; category?: string; kind?: ItemKind; stock?: StockFilter; status?: string; page?: number; limit?: number },
  ) => (await apiService.get('/inventory/items', { params: clean({ branch, ...params }) })) as unknown as Page<InventoryItem>,
  exportItems: async (branch: string) => data<InventoryItem[]>(await apiService.get('/inventory/items/export', { params: { branch } })),
  item: async (id: string) => data<InventoryItem>(await apiService.get(`/inventory/items/${id}`)),
  createItem: async (branch: string, body: ItemInput) =>
    data<InventoryItem>(await apiService.post('/inventory/items', clean(body), { params: { branch } })),
  updateItem: async (id: string, body: Partial<ItemInput>) => data<InventoryItem>(await apiService.patch(`/inventory/items/${id}`, body)),
  removeItem: async (id: string) => data<{ archived: boolean }>(await apiService.delete(`/inventory/items/${id}`)),

  setCheckReminder: async (id: string, body: { date: string; note?: string }) =>
    data<InventoryItem>(await apiService.put(`/inventory/items/${id}/check-reminder`, clean(body))),
  clearCheckReminder: async (id: string) => data<InventoryItem>(await apiService.delete(`/inventory/items/${id}/check-reminder`)),
  recordCheck: async (id: string, body: { condition?: string; note?: string; nextDate?: string }) =>
    data<InventoryItem>(await apiService.post(`/inventory/items/${id}/checks`, clean(body))),

  movements: async (branch: string, params: { item?: string; type?: MovementType; page?: number; limit?: number }) =>
    (await apiService.get('/inventory/movements', { params: clean({ branch, ...params }) })) as unknown as Page<InventoryMovement>,
  loans: async (branch: string, params: { item?: string; only?: 'overdue'; page?: number; limit?: number }) =>
    (await apiService.get('/inventory/loans', { params: clean({ branch, ...params }) })) as unknown as Page<InventoryMovement>,
  record: async (body: MovementInput) => data<InventoryMovement>(await apiService.post('/inventory/movements', clean(body))),
}
