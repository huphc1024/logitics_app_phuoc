import { apiClient } from './client'

export interface Product {
  id: number
  code: string
  name: string
  description?: string
  unit: string
  category?: string
  current_stock: number
  min_stock: number
  max_stock: number
  unit_price: number
  created_at: string
  updated_at: string
}

export interface ProductCreate {
  code: string
  name: string
  description?: string
  unit: string
  category?: string
  min_stock?: number
  max_stock?: number
  unit_price?: number
}

export interface ProductUpdate {
  name?: string
  description?: string
  unit?: string
  category?: string
  min_stock?: number
  max_stock?: number
  unit_price?: number
}

export const productApi = {
  getAll: async (params?: { skip?: number; limit?: number; search?: string; category?: string }) => {
    const response = await apiClient.get<Product[]>('/products/', { params })
    return response.data
  },

  getById: async (id: number) => {
    const response = await apiClient.get<Product>(`/products/${id}`)
    return response.data
  },

  getByCode: async (code: string) => {
    const response = await apiClient.get<Product>(`/products/by-code/${encodeURIComponent(code)}`)
    return response.data
  },

  create: async (data: ProductCreate) => {
    const response = await apiClient.post<Product>('/products/', data)
    return response.data
  },

  update: async (id: number, data: ProductUpdate) => {
    const response = await apiClient.put<Product>(`/products/${id}`, data)
    return response.data
  },

  delete: async (id: number) => {
    await apiClient.delete(`/products/${id}`)
  },
}
