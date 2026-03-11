import { apiClient } from './client'

export interface Warehouse {
  id: number
  code: string
  name: string
  address?: string
  manager?: string
  phone?: string
  created_at: string
  updated_at: string
}

export interface WarehouseCreate {
  code: string
  name: string
  address?: string
  manager?: string
  phone?: string
}

export const warehouseApi = {
  getAll: async () => {
    const response = await apiClient.get<Warehouse[]>('/warehouses/')
    return response.data
  },

  getById: async (id: number) => {
    const response = await apiClient.get<Warehouse>(`/warehouses/${id}`)
    return response.data
  },

  create: async (data: WarehouseCreate) => {
    const response = await apiClient.post<Warehouse>('/warehouses/', data)
    return response.data
  },
}
