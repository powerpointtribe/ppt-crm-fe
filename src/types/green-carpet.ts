export interface SoProduct {
  _id: string
  name: string
  defaultCostPrice: number
  defaultSellPrice: number
  isActive: boolean
  defaultProfitMargin?: number
  createdAt: string
  updatedAt: string
}

export interface SoProductWithStock extends SoProduct {
  currentStock: number
  reservedStock: number
  availableStock: number
  weeklyOrderId?: string
  weeklyOrderDate?: string
}

export interface SoWeeklyOrder {
  _id: string
  date: string
  notes?: string
  cashReceived: number
  transferReceived: number
  items: SoOrderItem[]
  totalCost: number
  totalRevenue: number
  totalProfit: number
  actualTotalCost: number
  actualTotalRevenue: number
  actualTotalProfit: number
  totalGiveawayCost: number
  totalExpenses: number
  totalPaymentsReceived: number
  totalDebt: number
  trueNetProfit: number
  salesCompletionPercentage: number
  hasSalesData: boolean
  effectiveSalesRevenue: number
  debts?: SoDebt[]
  giveaways?: SoGiveaway[]
  expenses?: SoExpense[]
  createdAt: string
}

export interface SoOrderItem {
  _id: string
  product: string | SoProduct
  productName: string
  quantity: number
  costPrice: number
  sellPrice: number
  totalCost: number
  totalRevenue: number
  totalProfit: number
  sales?: SoSalesEntry
  hasSales: boolean
}

export interface SoSalesEntry {
  _id: string
  quantitySold: number
  actualSellPrice: number
  notes?: string
  totalRevenue: number
  totalCost: number
  actualProfit: number
  quantityRemaining: number
  sellThroughRate: number
  plannedVsActualVariance: number
}

export interface SoCustomerOrder {
  _id: string
  orderReference: string
  customerName: string
  phoneNumber?: string
  orderDate: string
  totalAmount: number
  paymentMethod: 'pay_on_collection' | 'pay_now'
  status: 'pending' | 'preparing' | 'ready' | 'completed' | 'cancelled'
  items: SoCustomerOrderItem[]
  collectionNotes?: string
  collectedAt?: string
  collectedBy?: string
  createdAt: string
}

export interface SoCustomerOrderItem {
  product: string
  productName: string
  quantity: number
  unitPrice: number
}

export interface SoCustomer {
  _id: string
  name: string
  phone?: string
  birthday?: string
  anniversary?: string
  notes?: string
  totalDebt?: number
  createdAt: string
}

export interface SoDebt {
  _id: string
  customer: string | SoCustomer
  customerName: string
  weeklyOrder?: string
  amount: number
  amountPaid: number
  outstandingAmount: number
  description: string
  dateCreated: string
  datePaid?: string
  status: 'outstanding' | 'partial' | 'paid'
  notes?: string
  createdAt: string
}

export interface SoGiveaway {
  _id: string
  weeklyOrder: string
  product: string | SoProduct
  productName: string
  orderDate: string
  quantity: number
  recipient: string
  costPrice: number
  totalCost: number
  dateGiven: string
  notes?: string
}

export interface SoExpense {
  _id: string
  weeklyOrder?: string
  orderDate?: string
  category: string
  categoryDisplay: string
  amount: number
  description: string
  date: string
  notes?: string
}

export interface SoDashboardStats {
  ytdRevenue: number
  currentWeekProfit: number
  topSellingItems: Array<{ productName: string; totalQuantity: number; totalRevenue: number }>
  outstandingDebt: number
  totalCustomerOrders: number
  pendingCustomerOrders: number
}
