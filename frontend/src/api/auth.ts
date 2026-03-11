import { apiClient } from './client'

export type UserRole = 'system' | 'employee' | 'management'

export interface User {
  id: number
  username: string
  email: string
  full_name?: string
  role: UserRole
  is_active: boolean
  base_salary?: number
  created_by?: string
  created_at: string
  updated_at: string
}

export interface LoginRequest {
  username: string
  password: string
}

export interface LoginResponse {
  access_token: string
  token_type: string
  user: User
}

export interface UserUpdate {
  email?: string
  full_name?: string
  role?: UserRole
  is_active?: boolean
  password?: string
  base_salary?: number
}

export interface UserCreatePayload {
  username: string
  email: string
  full_name?: string
  role: UserRole
  password: string
  base_salary?: number
}

export const authApi = {
  login: async (data: LoginRequest): Promise<LoginResponse> => {
    const response = await apiClient.post<LoginResponse>('/auth/login-json', data)
    return response.data
  },

  getCurrentUser: async (): Promise<User> => {
    const response = await apiClient.get<User>('/auth/me')
    return response.data
  },

  getUsers: async (): Promise<User[]> => {
    const response = await apiClient.get<User[]>('/auth/users')
    return response.data
  },

  createUser: async (data: UserCreatePayload): Promise<User> => {
    const response = await apiClient.post<User>('/auth/users', data)
    return response.data
  },

  updateUser: async (id: number, data: UserUpdate): Promise<User> => {
    const response = await apiClient.put<User>(`/auth/users/${id}`, data)
    return response.data
  },

  deleteUser: async (id: number): Promise<void> => {
    await apiClient.delete(`/auth/users/${id}`)
  },
}
