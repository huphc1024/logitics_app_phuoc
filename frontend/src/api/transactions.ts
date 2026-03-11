import { apiClient } from './client'
import { Product } from './products'

export type TransactionType = 'import' | 'export'

export interface Transaction {
  id: number
  product_id: number
  transaction_type: TransactionType
  quantity: number
  unit_price: number
  total_amount: number
  reference_number?: string
  notes?: string
  created_by?: string
  created_at: string
  product?: Product
}

export interface TransactionCreate {
  product_id: number
  transaction_type: TransactionType
  quantity: number
  unit_price: number
  reference_number?: string
  notes?: string
  created_by?: string
}

export interface TransactionSummary {
  import: {
    count: number
    total_quantity: number
    total_amount: number
  }
  export: {
    count: number
    total_quantity: number
    total_amount: number
  }
  net: {
    quantity: number
    amount: number
  }
}

export const transactionApi = {
  import: async (data: TransactionCreate) => {
    const response = await apiClient.post<Transaction>('/transactions/import', data)
    return response.data
  },

  export: async (data: TransactionCreate) => {
    const response = await apiClient.post<Transaction>('/transactions/export', data)
    return response.data
  },

  getAll: async (params?: {
    skip?: number
    limit?: number
    transaction_type?: TransactionType
    product_id?: number
    start_date?: string
    end_date?: string
  }) => {
    const response = await apiClient.get<Transaction[]>('/transactions/', { params })
    return response.data
  },

  getById: async (id: number) => {
    const response = await apiClient.get<Transaction>(`/transactions/${id}`)
    return response.data
  },

  getSummary: async (params?: { start_date?: string; end_date?: string }) => {
    const response = await apiClient.get<TransactionSummary>('/transactions/reports/summary', { params })
    return response.data
  },
}
