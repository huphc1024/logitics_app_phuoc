import { apiClient } from './client'

export type AttendanceStatus = 'ON_TIME' | 'LATE' | 'EARLY_LEAVE' | 'ABSENT'

export interface Attendance {
  id: number
  user_id: number
  working_date: string
  check_in_time: string | null
  check_out_time: string | null
  total_working_hours: number
  attendance_status: AttendanceStatus
  created_at: string
  updated_at: string
  user?: {
    id: number
    username: string
    full_name?: string
    email: string
    role: string
  }
}

export interface AttendanceUpdate {
  check_in_time?: string
  check_out_time?: string
  attendance_status?: AttendanceStatus
}

export const attendanceApi = {
  checkIn: async (): Promise<Attendance> => {
    const response = await apiClient.post<Attendance>('/attendance/check-in')
    return response.data
  },

  checkOut: async (): Promise<Attendance> => {
    const response = await apiClient.post<Attendance>('/attendance/check-out')
    return response.data
  },

  getToday: async (userId?: number): Promise<Attendance | null> => {
    const params = userId ? { user_id: userId } : {}
    const response = await apiClient.get<Attendance | null>('/attendance/today', { params })
    return response.data
  },

  getHistory: async (params?: {
    user_id?: number
    start_date?: string
    end_date?: string
    skip?: number
    limit?: number
  }): Promise<Attendance[]> => {
    const response = await apiClient.get<Attendance[]>('/attendance/history', { params })
    return response.data
  },

  update: async (attendanceId: number, data: AttendanceUpdate): Promise<Attendance> => {
    const response = await apiClient.put<Attendance>(`/attendance/${attendanceId}`, data)
    return response.data
  },
}
