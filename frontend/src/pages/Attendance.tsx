import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { Clock, CheckCircle2, XCircle, AlertCircle, Calendar, User, Edit, Save, X } from 'lucide-react'
import { attendanceApi, Attendance as AttendanceType, AttendanceStatus } from '../api/attendance'
import { useAuth } from '../contexts/AuthContext'
import { authApi } from '../api/auth'
import ConfirmDialog from '../components/ConfirmDialog'

const statusLabels: Record<AttendanceStatus, string> = {
  ON_TIME: 'Đúng giờ',
  LATE: 'Muộn',
  EARLY_LEAVE: 'Về sớm',
  ABSENT: 'Vắng mặt',
}

const statusColors: Record<AttendanceStatus, string> = {
  ON_TIME: 'bg-green-100 text-green-800',
  LATE: 'bg-yellow-100 text-yellow-800',
  EARLY_LEAVE: 'bg-orange-100 text-orange-800',
  ABSENT: 'bg-red-100 text-red-800',
}

const Attendance = () => {
  const { user: currentUser } = useAuth()
  const queryClient = useQueryClient()
  const [selectedUserId, setSelectedUserId] = useState<number | undefined>(undefined)
  const [startDate, setStartDate] = useState<string>('')
  const [endDate, setEndDate] = useState<string>('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editData, setEditData] = useState<Partial<AttendanceType>>({})
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean
    title: string
    message: string
    onConfirm: () => void
  }>({ open: false, title: '', message: '', onConfirm: () => {} })

  // Get today's attendance
  const { data: todayAttendance, isLoading: loadingToday } = useQuery(
    ['attendance-today', selectedUserId || currentUser?.id],
    () => attendanceApi.getToday(selectedUserId),
    { refetchInterval: 30000 } // Refresh every 30 seconds
  )

  // Get attendance history
  const { data: history, isLoading: loadingHistory } = useQuery(
    ['attendance-history', selectedUserId, startDate, endDate],
    () => attendanceApi.getHistory({
      user_id: selectedUserId,
      start_date: startDate || undefined,
      end_date: endDate || undefined,
      limit: 100
    })
  )

  // Get users list (for managers to filter)
  const { data: users } = useQuery(
    'users',
    () => authApi.getUsers(),
    { enabled: currentUser?.role === 'management' || currentUser?.role === 'system' }
  )

  // Check-in mutation
  const checkInMutation = useMutation(attendanceApi.checkIn, {
    onSuccess: () => {
      queryClient.invalidateQueries('attendance-today')
      queryClient.invalidateQueries('attendance-history')
    },
    onError: (error: any) => {
      alert(error?.response?.data?.detail || 'Check-in thất bại')
    }
  })

  // Check-out mutation
  const checkOutMutation = useMutation(attendanceApi.checkOut, {
    onSuccess: () => {
      queryClient.invalidateQueries('attendance-today')
      queryClient.invalidateQueries('attendance-history')
    },
    onError: (error: any) => {
      alert(error?.response?.data?.detail || 'Check-out thất bại')
    }
  })

  // Update mutation (SYSTEM only)
  const updateMutation = useMutation(
    ({ id, data }: { id: number; data: any }) => attendanceApi.update(id, data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('attendance-history')
        setEditingId(null)
        setEditData({})
      },
      onError: (error: any) => {
        alert(error?.response?.data?.detail || 'Cập nhật thất bại')
      }
    }
  )

  const handleCheckIn = () => {
    setConfirmDialog({
      open: true,
      title: 'Xác nhận Check-in',
      message: 'Bạn có chắc muốn check-in?',
      onConfirm: () => {
        checkInMutation.mutate()
        setConfirmDialog({ ...confirmDialog, open: false })
      }
    })
  }

  const handleCheckOut = () => {
    setConfirmDialog({
      open: true,
      title: 'Xác nhận Check-out',
      message: 'Bạn có chắc muốn check-out?',
      onConfirm: () => {
        checkOutMutation.mutate()
        setConfirmDialog({ ...confirmDialog, open: false })
      }
    })
  }

  const formatTime = (dateString: string | null) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN')
  }

  // Filter users based on role
  const visibleUsers = users?.filter(u => {
    if (currentUser?.role === 'system') return true
    if (currentUser?.role === 'management') return u.role === 'employee'
    return false
  }) || []

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Chấm công</h1>
      </div>

      {/* Today's Attendance Card */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Calendar size={20} />
          Hôm nay
        </h2>
        
        {loadingToday ? (
          <div className="text-gray-500">Đang tải...</div>
        ) : todayAttendance ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-gray-500">Check-in</p>
              <p className="text-lg font-medium">
                {formatTime(todayAttendance.check_in_time)}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Check-out</p>
              <p className="text-lg font-medium">
                {formatTime(todayAttendance.check_out_time)}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Tổng giờ làm</p>
              <p className="text-lg font-medium">
                {todayAttendance.total_working_hours.toFixed(2)}h
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Trạng thái</p>
              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                statusColors[todayAttendance.attendance_status]
              }`}>
                {statusLabels[todayAttendance.attendance_status]}
              </span>
            </div>
          </div>
        ) : (
          <div className="text-gray-500">Chưa check-in hôm nay</div>
        )}

        {/* Check-in/Check-out Buttons */}
        <div className="mt-4 flex gap-3">
          {!todayAttendance?.check_in_time && (
            <button
              onClick={handleCheckIn}
              disabled={checkInMutation.isLoading}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
            >
              <CheckCircle2 size={18} />
              Check-in
            </button>
          )}
          {todayAttendance?.check_in_time && !todayAttendance?.check_out_time && (
            <button
              onClick={handleCheckOut}
              disabled={checkOutMutation.isLoading}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 flex items-center gap-2"
            >
              <XCircle size={18} />
              Check-out
            </button>
          )}
        </div>
      </div>

      {/* Filters (for managers/system) */}
      {(currentUser?.role === 'management' || currentUser?.role === 'system') && (
        <div className="bg-white rounded-lg shadow p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {visibleUsers.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nhân viên</label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  value={selectedUserId || ''}
                  onChange={(e) => setSelectedUserId(e.target.value ? parseInt(e.target.value) : undefined)}
                >
                  <option value="">Tất cả</option>
                  {visibleUsers.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.full_name || u.username}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Từ ngày</label>
              <input
                type="date"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Đến ngày</label>
              <input
                type="date"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
        </div>
      )}

      {/* History Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b">
          <h2 className="text-xl font-semibold text-gray-900">Lịch sử chấm công</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ngày</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nhân viên</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Check-in</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Check-out</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Giờ làm</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trạng thái</th>
                {currentUser?.role === 'system' && (
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Thao tác</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loadingHistory ? (
                <tr>
                  <td colSpan={currentUser?.role === 'system' ? 7 : 6} className="px-6 py-4 text-center text-gray-500">
                    Đang tải...
                  </td>
                </tr>
              ) : history && history.length > 0 ? (
                history.map((att) => (
                  <tr key={att.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {formatDate(att.working_date)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {att.user?.full_name || att.user?.username || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {formatTime(att.check_in_time)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {formatTime(att.check_out_time)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {att.total_working_hours.toFixed(2)}h
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        statusColors[att.attendance_status]
                      }`}>
                        {statusLabels[att.attendance_status]}
                      </span>
                    </td>
                    {currentUser?.role === 'system' && (
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                        {editingId === att.id ? (
                          <div className="flex flex-col gap-2 items-end">
                            <div className="flex flex-col gap-1 text-left">
                              <input
                                type="datetime-local"
                                className="text-xs px-2 py-1 border rounded"
                                value={editData.check_in_time ? new Date(editData.check_in_time).toISOString().slice(0, 16) : ''}
                                onChange={(e) => setEditData({ ...editData, check_in_time: e.target.value ? new Date(e.target.value).toISOString() : undefined })}
                                placeholder="Check-in"
                              />
                              <input
                                type="datetime-local"
                                className="text-xs px-2 py-1 border rounded"
                                value={editData.check_out_time ? new Date(editData.check_out_time).toISOString().slice(0, 16) : ''}
                                onChange={(e) => setEditData({ ...editData, check_out_time: e.target.value ? new Date(e.target.value).toISOString() : undefined })}
                                placeholder="Check-out"
                              />
                              <select
                                className="text-xs px-2 py-1 border rounded"
                                value={editData.attendance_status || att.attendance_status}
                                onChange={(e) => setEditData({ ...editData, attendance_status: e.target.value as AttendanceStatus })}
                              >
                                {Object.entries(statusLabels).map(([value, label]) => (
                                  <option key={value} value={value}>{label}</option>
                                ))}
                              </select>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => {
                                  updateMutation.mutate({ id: att.id, data: editData })
                                }}
                                className="text-green-600 hover:text-green-700"
                                disabled={updateMutation.isLoading}
                              >
                                <Save size={16} />
                              </button>
                              <button
                                onClick={() => {
                                  setEditingId(null)
                                  setEditData({})
                                }}
                                className="text-gray-600 hover:text-gray-700"
                              >
                                <X size={16} />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setEditingId(att.id)
                              setEditData({
                                check_in_time: att.check_in_time || undefined,
                                check_out_time: att.check_out_time || undefined,
                                attendance_status: att.attendance_status
                              })
                            }}
                            className="text-blue-600 hover:text-blue-700"
                          >
                            <Edit size={16} />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={currentUser?.role === 'system' ? 7 : 6} className="px-6 py-4 text-center text-gray-500">
                    Chưa có dữ liệu
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDialog.open}
        title={confirmDialog.title}
        message={confirmDialog.message}
        onConfirm={confirmDialog.onConfirm}
        onClose={() => setConfirmDialog({ ...confirmDialog, open: false })}
      />
    </div>
  )
}

export default Attendance
