import { apiClient } from './client'

export interface Salary {
  id: number
  user_id: number
  base_salary: number
  bonus: number
  deduction: number
  final_salary: number
  salary_month: string
  note: string | null
  created_at: string
  updated_at: string
}

export interface SalaryWithUser extends Salary {
  user_name: string
  user_role: string
}

export interface SalaryCreate {
  user_id: number
  base_salary: number
  bonus?: number
  deduction?: number
  final_salary?: number
  salary_month: string
  note?: string
}

export interface SalaryUpdate {
  base_salary?: number
  bonus?: number
  deduction?: number
  final_salary?: number
  note?: string
}

export interface SalaryCalculateRequest {
  user_id: number
  salary_month: string
  base_salary: number
  bonus?: number
  deduction?: number
}

export const salaryApi = {
  // SYSTEM only
  calculate: async (data: SalaryCalculateRequest): Promise<Salary> => {
    const response = await apiClient.post<Salary>('/salary/calculate', data)
    return response.data
  },

  create: async (data: SalaryCreate): Promise<Salary> => {
    const response = await apiClient.post<Salary>('/salary/', data)
    return response.data
  },

  update: async (id: number, data: SalaryUpdate): Promise<Salary> => {
    const response = await apiClient.put<Salary>(`/salary/${id}`, data)
    return response.data
  },

  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/salary/${id}`)
  },

  getAll: async (params?: {
    salary_month?: string
    user_id?: number
  }): Promise<SalaryWithUser[]> => {
    const response = await apiClient.get<SalaryWithUser[]>('/salary/', { params })
    return response.data
  },

  // EMPLOYER only
  getMySalary: async (salary_month?: string): Promise<Salary[]> => {
    const response = await apiClient.get<Salary[]>('/salary/me', {
      params: salary_month ? { salary_month } : {}
    })
    return response.data
  },

  // MANAGER only
  getEmployerSalaries: async (salary_month?: string): Promise<SalaryWithUser[]> => {
    const response = await apiClient.get<SalaryWithUser[]>('/salary/employers', {
      params: salary_month ? { salary_month } : {}
    })
    return response.data
  },
}
