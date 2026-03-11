import { apiClient } from './client'

export interface StockReport {
  product_id: number
  product_code: string
  product_name: string
  current_stock: number
  unit: string
  min_stock: number
  max_stock: number
  status: 'OK' | 'LOW' | 'OUT' | 'OVER'
}

export const reportApi = {
  getStockReport: async (params?: { low_stock_only?: boolean; out_of_stock_only?: boolean }) => {
    const response = await apiClient.get<StockReport[]>('/reports/stock', { params })
    return response.data
  },

  getProductStockReport: async (productId: number) => {
    const response = await apiClient.get<StockReport>(`/reports/stock/${productId}`)
    return response.data
  },
}
