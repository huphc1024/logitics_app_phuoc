import { apiClient } from './client'

export interface DashboardSummary {
  total_users: number
  total_employers: number
  total_managers: number
  today_attendance: {
    on_time: number
    late: number
    absent: number
  }
  total_working_hours_this_month: number
  on_time_change_percent: number
  working_hours_change_percent: number
}

export interface AttendanceTrend {
  date: string
  on_time: number
  late: number
  absent: number
  on_time_prev: number
  late_prev: number
  absent_prev: number
}

export interface WorkingHours {
  date: string
  total_hours: number
  total_hours_prev: number
}

export interface AttendanceTableItem {
  id: number
  user_name: string
  role: string
  working_date: string
  check_in_time: string | null
  check_out_time: string | null
  status: string
  total_hours: number
}

export interface LogisticsSummary {
  total_products: number
  low_stock_count: number
  out_of_stock_count: number
  total_import_this_month: number
  total_export_this_month: number
  total_import_amount_this_month: number
  total_export_amount_this_month: number
  import_change_percent: number
  export_change_percent: number
}

export interface TransactionTrend {
  date: string
  import_quantity: number
  export_quantity: number
  import_amount: number
  export_amount: number
  import_quantity_prev: number
  export_quantity_prev: number
  import_amount_prev: number
  export_amount_prev: number
}

export const dashboardApi = {
  getSummary: async (): Promise<DashboardSummary> => {
    const response = await apiClient.get<DashboardSummary>('/dashboard/summary')
    return response.data
  },

  getAttendanceTrend: async (days: number = 30): Promise<AttendanceTrend[]> => {
    const response = await apiClient.get<AttendanceTrend[]>('/dashboard/attendance-trend', {
      params: { days }
    })
    return response.data
  },

  getWorkingHours: async (days: number = 30): Promise<WorkingHours[]> => {
    const response = await apiClient.get<WorkingHours[]>('/dashboard/working-hours', {
      params: { days }
    })
    return response.data
  },

  getAttendanceTable: async (params?: {
    start_date?: string
    end_date?: string
    status?: string
    skip?: number
    limit?: number
    sort_by?: string
  }): Promise<AttendanceTableItem[]> => {
    const response = await apiClient.get<AttendanceTableItem[]>('/dashboard/attendance-table', {
      params
    })
    return response.data
  },

  getSalaryOverview: async (months: number = 6): Promise<any[]> => {
    const response = await apiClient.get<any[]>('/dashboard/salary-overview', {
      params: { months }
    })
    return response.data
  },

  getLogisticsSummary: async (): Promise<LogisticsSummary> => {
    const response = await apiClient.get<LogisticsSummary>('/dashboard/logistics-summary')
    return response.data
  },

  getTransactionTrend: async (days: number = 30): Promise<TransactionTrend[]> => {
    const response = await apiClient.get<TransactionTrend[]>('/dashboard/transaction-trend', {
      params: { days }
    })
    return response.data
  },
}
