import { apiClient } from './client'

export interface WorkingTimeSettings {
  working_start_time: string
  working_end_time: string
  late_threshold_minutes: number
  early_leave_threshold_minutes: number
  working_days_per_week: number
}

export interface WorkingTimeSettingsUpdate {
  working_start_time?: string
  working_end_time?: string
  late_threshold_minutes?: number
  early_leave_threshold_minutes?: number
  working_days_per_week?: number
}

export const settingsApi = {
  getWorkingTime: async (): Promise<WorkingTimeSettings> => {
    const response = await apiClient.get<WorkingTimeSettings>('/settings/working-time')
    return response.data
  },

  updateWorkingTime: async (data: WorkingTimeSettingsUpdate): Promise<WorkingTimeSettings> => {
    const response = await apiClient.put<WorkingTimeSettings>('/settings/working-time', data)
    return response.data
  },
}
