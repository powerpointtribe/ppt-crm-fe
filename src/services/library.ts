import { apiService } from './api'

export type BookShow = 'available' | 'out' | 'website' | 'archived'
export type LoanStatus = 'out' | 'overdue' | 'returned' | 'lost'

export interface BookCategory {
  _id: string
  name: string
  description?: string
  color: string
  bookCount?: number
}

export interface Book {
  _id: string
  branch: string
  title: string
  author: string
  isbn?: string
  description?: string
  coverImage?: string
  category?: { _id: string; name: string; color: string } | null
  publisher?: string
  publishedYear?: number
  location?: string
  totalQuantity: number
  availableQuantity: number
  price?: number
  showOnWebsite: boolean
  archived: boolean
  timesBorrowed?: number
  createdAt: string
}

export interface Loan {
  _id: string
  book: { _id: string; title: string; author: string; coverImage?: string; location?: string } | null
  member: { _id: string; firstName: string; lastName: string; phone?: string; email?: string } | null
  borrowDate: string
  dueDate: string
  returnDate?: string
  status: 'borrowed' | 'returned' | 'lost'
  renewals: number
  notes?: string
  returnNote?: string
  issuedBy?: { _id: string; firstName: string; lastName: string } | null
  returnedTo?: { _id: string; firstName: string; lastName: string } | null
}

export interface LibrarySummary {
  titles: number
  copies: number
  available: number
  onWebsite: number
  value: number
  out: number
  overdue: number
  dueSoon: number
  borrowedThisMonth: number
  popular: { _id: string; title: string; author: string; times: number }[]
}

export interface BookInput {
  title: string
  author: string
  isbn?: string | null
  description?: string | null
  coverImage?: string | null
  category?: string | null
  publisher?: string | null
  publishedYear?: number | null
  location?: string | null
  totalQuantity?: number
  price?: number | null
  showOnWebsite?: boolean
  archived?: boolean
}

type Page<T> = { data: T[]; total: number; page: number; limit: number }
const data = <T,>(r: any): T => (r as any).data
const clean = (o: Record<string, any>) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '' && v !== null))

export const isOverdue = (l: Pick<Loan, 'status' | 'dueDate'>) =>
  l.status === 'borrowed' && new Date(l.dueDate).getTime() < Date.now()

/** Whole days between now and the due date: negative once it has passed. */
export const daysLeft = (l: Pick<Loan, 'dueDate'>) => Math.ceil((new Date(l.dueDate).getTime() - Date.now()) / 86_400_000)

export const copies = (n: number) => `${n.toLocaleString()} ${n === 1 ? 'copy' : 'copies'}`

export const libraryService = {
  summary: async (branch: string) => data<LibrarySummary>(await apiService.get('/library/summary', { params: { branch } })),

  categories: async (branch: string) => data<BookCategory[]>(await apiService.get('/library/categories', { params: { branch } })),
  createCategory: async (branch: string, body: { name: string; description?: string; color?: string }) =>
    data<BookCategory>(await apiService.post('/library/categories', body, { params: { branch } })),
  updateCategory: async (id: string, body: { name: string; description?: string; color?: string }) =>
    data<BookCategory>(await apiService.patch(`/library/categories/${id}`, body)),
  removeCategory: async (id: string) => apiService.delete(`/library/categories/${id}`),

  books: async (branch: string, params: { search?: string; category?: string; show?: BookShow; page?: number; limit?: number }) =>
    (await apiService.get('/library/books', { params: clean({ branch, ...params }) })) as unknown as Page<Book>,
  book: async (id: string) => data<Book>(await apiService.get(`/library/books/${id}`)),
  createBook: async (branch: string, body: BookInput) =>
    data<Book>(await apiService.post('/library/books', clean(body), { params: { branch } })),
  /** Blanks are sent as null so a cleared field is really cleared. */
  updateBook: async (id: string, body: Partial<BookInput>) => data<Book>(await apiService.patch(`/library/books/${id}`, body)),
  removeBook: async (id: string) => data<{ archived: boolean }>(await apiService.delete(`/library/books/${id}`)),

  loans: async (
    branch: string,
    params: { status?: LoanStatus; book?: string; member?: string; search?: string; page?: number; limit?: number },
  ) => (await apiService.get('/library/loans', { params: clean({ branch, ...params }) })) as unknown as Page<Loan>,
  lend: async (body: { book: string; member: string; dueDate?: string; notes?: string }) =>
    data<Loan>(await apiService.post('/library/loans', clean(body))),
  returnLoan: async (id: string, body: { lost?: boolean; note?: string }) =>
    data<Loan>(await apiService.post(`/library/loans/${id}/return`, clean(body))),
  renew: async (id: string, dueDate: string) => data<Loan>(await apiService.post(`/library/loans/${id}/renew`, { dueDate })),
}
