import { useState, useRef } from 'react'
import { useQuery } from 'react-query'
import {
  Users,
  UserCheck,
  UserCog,
  Clock,
  TrendingUp,
  TrendingDown,
  Calendar,
  Filter,
  ArrowUpDown,
  Package,
  PackageCheck,
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  DollarSign,
} from 'lucide-react'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { dashboardApi, DashboardSummary, AttendanceTrend, WorkingHours, AttendanceTableItem, LogisticsSummary, TransactionTrend } from '../api/dashboard'
import { useAuth } from '../contexts/AuthContext'
import { format, subDays, parseISO } from 'date-fns'

const statusLabels: Record<string, string> = {
  ON_TIME: 'Đúng giờ',
  LATE: 'Muộn',
  EARLY_LEAVE: 'Về sớm',
  ABSENT: 'Vắng mặt',
}

const statusColors: Record<string, string> = {
  ON_TIME: 'bg-green-100 text-green-800',
  LATE: 'bg-yellow-100 text-yellow-800',
  EARLY_LEAVE: 'bg-orange-100 text-orange-800',
  ABSENT: 'bg-red-100 text-red-800',
}

const Dashboard = () => {
  const { user: currentUser } = useAuth()
  const [dateRange, setDateRange] = useState({
    start: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
    end: format(new Date(), 'yyyy-MM-dd'),
  })
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [sortBy, setSortBy] = useState<string>('total_hours')

  const isEmployee = currentUser?.role === 'employee'
  
  // Refs for date inputs
  const startDateInputRef = useRef<HTMLInputElement>(null)
  const endDateInputRef = useRef<HTMLInputElement>(null)
  
  const handleCalendarIconClick = (inputRef: React.RefObject<HTMLInputElement>) => {
    inputRef.current?.showPicker?.() || inputRef.current?.focus()
  }

  const { data: summary, isLoading: loadingSummary } = useQuery(
    'dashboard-summary',
    dashboardApi.getSummary,
    { enabled: !isEmployee } // Only fetch for SYSTEM and MANAGEMENT
  )

  const { data: logisticsSummary, isLoading: loadingLogistics } = useQuery(
    'dashboard-logistics-summary',
    dashboardApi.getLogisticsSummary
  )

  const { data: attendanceTrend, isLoading: loadingTrend } = useQuery(
    'dashboard-attendance-trend',
    () => dashboardApi.getAttendanceTrend(30),
    { enabled: !isEmployee }
  )

  const { data: workingHours, isLoading: loadingHours } = useQuery(
    'dashboard-working-hours',
    () => dashboardApi.getWorkingHours(30),
    { enabled: !isEmployee }
  )

  const { data: attendanceTable, isLoading: loadingTable } = useQuery(
    ['dashboard-attendance-table', dateRange, statusFilter, sortBy],
    () =>
      dashboardApi.getAttendanceTable({
        start_date: dateRange.start,
        end_date: dateRange.end,
        status: statusFilter || undefined,
        sort_by: sortBy,
        limit: 50,
      }),
    { enabled: !isEmployee }
  )

  const { data: transactionTrend, isLoading: loadingTransactionTrend } = useQuery(
    'dashboard-transaction-trend',
    () => dashboardApi.getTransactionTrend(30)
  )

  const formatTime = (dateString: string | null) => {
    if (!dateString) return '-'
    try {
      return format(parseISO(dateString), 'HH:mm')
    } catch {
      return dateString
    }
  }

  const formatDate = (dateString: string) => {
    try {
      return format(parseISO(dateString), 'dd/MM/yyyy')
    } catch {
      return dateString
    }
  }

  const formatChartDate = (dateString: string) => {
    try {
      return format(parseISO(dateString), 'dd/MM')
    } catch {
      return dateString
    }
  }

  // Prepare chart data
  const trendChartData =
    attendanceTrend?.map((item) => ({
      date: formatChartDate(item.date),
      'Đúng giờ': item.on_time,
      'Muộn': item.late,
      'Vắng mặt': item.absent,
    })) || []

  const hoursChartData =
    workingHours?.map((item) => ({
      date: formatChartDate(item.date),
      'Tháng này': item.total_hours,
      'Tháng trước': item.total_hours_prev,
    })) || []

  const transactionChartData =
    transactionTrend?.map((item) => ({
      date: formatChartDate(item.date),
      'Nhập kho': item.import_quantity,
      'Xuất kho': item.export_quantity,
    })) || []

  const transactionAmountChartData =
    transactionTrend?.map((item) => ({
      date: formatChartDate(item.date),
      'Nhập kho': item.import_amount,
      'Xuất kho': item.export_amount,
    })) || []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
      </div>

      {/* Logistics Summary Cards - All roles can see */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Quản lý Kho & Sản phẩm</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Total Products */}
          <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Tổng sản phẩm</p>
                <p className="text-3xl font-bold text-gray-900">{logisticsSummary?.total_products || 0}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Package className="text-blue-600" size={24} />
              </div>
            </div>
          </div>

          {/* Low Stock */}
          <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Tồn kho thấp</p>
                <p className="text-3xl font-bold text-yellow-600">{logisticsSummary?.low_stock_count || 0}</p>
              </div>
              <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                <AlertTriangle className="text-yellow-600" size={24} />
              </div>
            </div>
          </div>

          {/* Out of Stock */}
          <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Hết hàng</p>
                <p className="text-3xl font-bold text-red-600">{logisticsSummary?.out_of_stock_count || 0}</p>
              </div>
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                <PackageCheck className="text-red-600" size={24} />
              </div>
            </div>
          </div>

          {/* Total Import This Month */}
          <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-600">Nhập kho (tháng này)</p>
              {logisticsSummary && logisticsSummary.import_change_percent !== 0 && (
                <div
                  className={`flex items-center gap-1 text-xs font-medium ${
                    logisticsSummary.import_change_percent > 0 ? 'text-green-600' : 'text-red-600'
                  }`}
                >
                  {logisticsSummary.import_change_percent > 0 ? (
                    <TrendingUp size={14} />
                  ) : (
                    <TrendingDown size={14} />
                  )}
                  {Math.abs(logisticsSummary.import_change_percent).toFixed(1)}%
                </div>
              )}
            </div>
            <p className="text-3xl font-bold text-green-600">
              {logisticsSummary?.total_import_this_month.toFixed(0) || '0'}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {logisticsSummary?.total_import_amount_this_month.toLocaleString('vi-VN') || '0'} đ
            </p>
          </div>

          {/* Total Export This Month */}
          <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-600">Xuất kho (tháng này)</p>
              {logisticsSummary && logisticsSummary.export_change_percent !== 0 && (
                <div
                  className={`flex items-center gap-1 text-xs font-medium ${
                    logisticsSummary.export_change_percent > 0 ? 'text-green-600' : 'text-red-600'
                  }`}
                >
                  {logisticsSummary.export_change_percent > 0 ? (
                    <TrendingUp size={14} />
                  ) : (
                    <TrendingDown size={14} />
                  )}
                  {Math.abs(logisticsSummary.export_change_percent).toFixed(1)}%
                </div>
              )}
            </div>
            <p className="text-3xl font-bold text-red-600">
              {logisticsSummary?.total_export_this_month.toFixed(0) || '0'}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {logisticsSummary?.total_export_amount_this_month.toLocaleString('vi-VN') || '0'} đ
            </p>
          </div>
        </div>
      </div>

      {/* Transaction Charts - All roles can see */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Transaction Quantity Trend */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Xu hướng Xuất Nhập Kho (Số lượng)</h2>
          {loadingTransactionTrend ? (
            <div className="h-64 flex items-center justify-center text-gray-500">Đang tải...</div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={transactionChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" stroke="#6b7280" fontSize={12} />
                <YAxis stroke="#6b7280" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="Nhập kho"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  name="Nhập kho"
                />
                <Line
                  type="monotone"
                  dataKey="Xuất kho"
                  stroke="#ef4444"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  name="Xuất kho"
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Transaction Amount Trend */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Xu hướng Xuất Nhập Kho (Giá trị)</h2>
          {loadingTransactionTrend ? (
            <div className="h-64 flex items-center justify-center text-gray-500">Đang tải...</div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={transactionAmountChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" stroke="#6b7280" fontSize={12} />
                <YAxis stroke="#6b7280" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                  }}
                  formatter={(value: number) => `${value.toLocaleString('vi-VN')} đ`}
                />
                <Legend />
                <Bar dataKey="Nhập kho" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Xuất kho" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Attendance Section - Only SYSTEM and MANAGEMENT */}
      {!isEmployee && (
        <>
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Quản lý Nhân sự & Chấm công</h2>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Users */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Tổng người dùng</p>
              <p className="text-3xl font-bold text-gray-900">{summary?.total_users || 0}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <Users className="text-blue-600" size={24} />
            </div>
          </div>
        </div>

        {/* Total Employers */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Tổng nhân viên</p>
              <p className="text-3xl font-bold text-gray-900">{summary?.total_employers || 0}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <UserCheck className="text-green-600" size={24} />
            </div>
          </div>
        </div>

        {/* Total Managers (SYSTEM only) */}
        {currentUser?.role === 'system' && (
          <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Tổng quản lý</p>
                <p className="text-3xl font-bold text-gray-900">{summary?.total_managers || 0}</p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <UserCog className="text-purple-600" size={24} />
              </div>
            </div>
          </div>
        )}

        {/* Today Attendance - On Time */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-gray-600">Đúng giờ hôm nay</p>
            {summary && summary.on_time_change_percent !== 0 && (
              <div
                className={`flex items-center gap-1 text-xs font-medium ${
                  summary.on_time_change_percent > 0 ? 'text-green-600' : 'text-red-600'
                }`}
              >
                {summary.on_time_change_percent > 0 ? (
                  <TrendingUp size={14} />
                ) : (
                  <TrendingDown size={14} />
                )}
                {Math.abs(summary.on_time_change_percent).toFixed(1)}%
              </div>
            )}
          </div>
          <p className="text-3xl font-bold text-green-600">{summary?.today_attendance.on_time || 0}</p>
        </div>

        {/* Today Attendance - Late */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-gray-600">Muộn hôm nay</p>
          </div>
          <p className="text-3xl font-bold text-yellow-600">{summary?.today_attendance.late || 0}</p>
        </div>

        {/* Today Attendance - Absent */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-gray-600">Vắng mặt hôm nay</p>
          </div>
          <p className="text-3xl font-bold text-red-600">{summary?.today_attendance.absent || 0}</p>
        </div>

        {/* Total Working Hours This Month */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-gray-600">Tổng giờ làm (tháng này)</p>
            {summary && summary.working_hours_change_percent !== 0 && (
              <div
                className={`flex items-center gap-1 text-xs font-medium ${
                  summary.working_hours_change_percent > 0 ? 'text-green-600' : 'text-red-600'
                }`}
              >
                {summary.working_hours_change_percent > 0 ? (
                  <TrendingUp size={14} />
                ) : (
                  <TrendingDown size={14} />
                )}
                {Math.abs(summary.working_hours_change_percent).toFixed(1)}%
              </div>
            )}
          </div>
          <p className="text-3xl font-bold text-indigo-600">
            {summary?.total_working_hours_this_month.toFixed(1) || '0.0'}h
          </p>
        </div>
      </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attendance Trend Line Chart */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Xu hướng Chấm công</h2>
          {loadingTrend ? (
            <div className="h-64 flex items-center justify-center text-gray-500">Đang tải...</div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trendChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" stroke="#6b7280" fontSize={12} />
                <YAxis stroke="#6b7280" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="Đúng giờ"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  name="Đúng giờ"
                />
                <Line
                  type="monotone"
                  dataKey="Muộn"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  name="Muộn"
                />
                <Line
                  type="monotone"
                  dataKey="Vắng mặt"
                  stroke="#ef4444"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  name="Vắng mặt"
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Working Hours Bar Chart */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Giờ làm việc</h2>
          {loadingHours ? (
            <div className="h-64 flex items-center justify-center text-gray-500">Đang tải...</div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={hoursChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" stroke="#6b7280" fontSize={12} />
                <YAxis stroke="#6b7280" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                  }}
                />
                <Legend />
                <Bar dataKey="Tháng này" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Tháng trước" fill="#a5b4fc" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

          {/* Attendance Table */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-100">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Bảng Chấm công</h2>
            <div className="flex items-center gap-3">
              {/* Date Range Filters */}
              <div className="flex items-center gap-2">
                <Calendar 
                  size={16} 
                  className="text-gray-400 cursor-pointer hover:text-gray-600" 
                  onClick={() => handleCalendarIconClick(startDateInputRef)}
                />
                <div className="relative">
                  <input
                    ref={startDateInputRef}
                    type="date"
                    className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white cursor-pointer"
                    value={dateRange.start}
                    onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                    onClick={(e) => {
                      // Ensure calendar opens on click
                      const target = e.target as HTMLInputElement
                      target.showPicker?.()
                    }}
                  />
                </div>
                <span className="text-gray-400">-</span>
                <div className="relative">
                  <input
                    ref={endDateInputRef}
                    type="date"
                    className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white cursor-pointer"
                    value={dateRange.end}
                    onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                    onClick={(e) => {
                      // Ensure calendar opens on click
                      const target = e.target as HTMLInputElement
                      target.showPicker?.()
                    }}
                  />
                </div>
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-2">
                <Filter size={16} className="text-gray-400" />
                <select
                  className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="">Tất cả trạng thái</option>
                  <option value="ON_TIME">Đúng giờ</option>
                  <option value="LATE">Muộn</option>
                  <option value="EARLY_LEAVE">Về sớm</option>
                  <option value="ABSENT">Vắng mặt</option>
                </select>
              </div>

              {/* Sort */}
              <div className="flex items-center gap-2">
                <ArrowUpDown size={16} className="text-gray-400" />
                <select
                  className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="total_hours">Sắp xếp theo giờ làm</option>
                  <option value="date">Sắp xếp theo ngày</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nhân viên</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Vai trò</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ngày làm việc</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Check-in</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Check-out</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trạng thái</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tổng giờ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loadingTable ? (
                <tr>
                  <td colSpan={7} className="px-6 py-4 text-center text-gray-500">
                    Đang tải...
                  </td>
                </tr>
              ) : attendanceTable && attendanceTable.length > 0 ? (
                attendanceTable.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {item.user_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {item.role === 'employee' ? 'Nhân viên' : item.role === 'management' ? 'Quản lý' : 'System'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {formatDate(item.working_date)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {formatTime(item.check_in_time)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {formatTime(item.check_out_time)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          statusColors[item.status] || 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {statusLabels[item.status] || item.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {item.total_hours.toFixed(2)}h
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-4 text-center text-gray-500">
                    Chưa có dữ liệu
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}
    </div>
  )
}

export default Dashboard
