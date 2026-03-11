import { useQuery, useMutation, useQueryClient } from 'react-query'
import { useState } from 'react'
import { Shield, Mail, UserCircle2, AlertTriangle, CheckCircle2, Pencil, Lock, Unlock, Trash2 } from 'lucide-react'
import { authApi, User, UserUpdate, UserCreatePayload, UserRole } from '../api/auth'
import { useAuth } from '../contexts/AuthContext'
import ConfirmDialog from '../components/ConfirmDialog'
import UserModal from '../components/UserModal'

const roleLabelMap: Record<string, string> = {
  system: 'Quản trị hệ thống',
  management: 'Quản lý',
  employee: 'Nhân viên',
}

const roleColorMap: Record<string, string> = {
  system: 'bg-red-100 text-red-800',
  management: 'bg-blue-100 text-blue-800',
  employee: 'bg-green-100 text-green-800',
}

type AlertType = 'success' | 'error'

interface ConfirmState {
  open: boolean
  title: string
  message: string
  confirmLabel: string
  onConfirm: (() => void) | null
}

const Employees = () => {
  const { user: currentUser } = useAuth()
  const queryClient = useQueryClient()
  const { data: users, isLoading } = useQuery<User[]>('users', authApi.getUsers)

  const [alert, setAlert] = useState<{ type: AlertType; message: string } | null>(null)
  const [confirm, setConfirm] = useState<ConfirmState>({
    open: false,
    title: '',
    message: '',
    confirmLabel: 'Xác nhận',
    onConfirm: null,
  })

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'locked'>('all')
  const [searchKeyword, setSearchKeyword] = useState('')
  const [apiErrors, setApiErrors] = useState<Record<string, string>>({})

  const updateUserMutation = useMutation(
    ({ id, data }: { id: number; data: UserUpdate }) => authApi.updateUser(id, data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('users')
        setAlert({ type: 'success', message: 'Cập nhật người dùng thành công' })
        setIsCreateModalOpen(false)
        setEditingUser(null)
        setApiErrors({})
      },
      onError: (error: any) => {
        const response = error?.response?.data
        const detail = response?.detail || 'Cập nhật người dùng thất bại'
        setAlert({ type: 'error', message: Array.isArray(detail) ? detail.map((d: any) => d.msg || d).join(', ') : detail })
        
        // Parse error để map vào field tương ứng
        const fieldErrors: Record<string, string> = {}
        
        // Xử lý Pydantic validation errors (array format)
        if (Array.isArray(detail)) {
          detail.forEach((err: any) => {
            const field = err.loc?.[err.loc.length - 1] // Lấy field name từ location
            if (field && err.msg) {
              // Map Pydantic field names to form field names
              if (field === 'email') {
                fieldErrors.email = err.msg.includes('email') ? 'Email không hợp lệ' : err.msg
              } else if (field === 'password') {
                fieldErrors.password = err.msg.includes('at least') || err.msg.includes('6') ? 'Mật khẩu phải có ít nhất 6 ký tự' : err.msg
              } else if (field === 'username') {
                fieldErrors.username = err.msg
              }
            }
          })
        } else if (typeof detail === 'string') {
          // Xử lý business logic errors
          if (detail.includes('Email đã tồn tại') || detail.toLowerCase().includes('email')) {
            fieldErrors.email = 'Email đã tồn tại'
          }
          if (detail.includes('Username đã tồn tại') || detail.toLowerCase().includes('username')) {
            fieldErrors.username = 'Username đã tồn tại'
          }
          if (detail.toLowerCase().includes('password') || detail.toLowerCase().includes('mật khẩu')) {
            fieldErrors.password = detail
          }
        }
        
        setApiErrors(fieldErrors)
        // Giữ modal mở để user có thể sửa lỗi
      },
    }
  )

  const deleteUserMutation = useMutation((id: number) => authApi.deleteUser(id), {
    onSuccess: () => {
      queryClient.invalidateQueries('users')
      setAlert({ type: 'success', message: 'Xóa người dùng thành công' })
    },
    onError: (error: any) => {
      const msg = error?.response?.data?.detail || 'Xóa người dùng thất bại'
      setAlert({ type: 'error', message: msg })
    },
  })

  const createUserMutation = useMutation(
    (data: UserCreatePayload) => authApi.createUser(data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('users')
        setAlert({ type: 'success', message: 'Thêm người dùng thành công' })
        setIsCreateModalOpen(false)
        setEditingUser(null)
        setApiErrors({})
      },
      onError: (error: any) => {
        const response = error?.response?.data
        const detail = response?.detail || 'Thêm người dùng thất bại'
        setAlert({ type: 'error', message: Array.isArray(detail) ? detail.map((d: any) => d.msg || d).join(', ') : detail })
        
        // Parse error để map vào field tương ứng
        const fieldErrors: Record<string, string> = {}
        
        // Xử lý Pydantic validation errors (array format)
        if (Array.isArray(detail)) {
          detail.forEach((err: any) => {
            const field = err.loc?.[err.loc.length - 1] // Lấy field name từ location
            if (field && err.msg) {
              // Map Pydantic field names to form field names
              if (field === 'email') {
                fieldErrors.email = err.msg.includes('email') ? 'Email không hợp lệ' : err.msg
              } else if (field === 'password') {
                fieldErrors.password = err.msg.includes('at least') || err.msg.includes('6') ? 'Mật khẩu phải có ít nhất 6 ký tự' : err.msg
              } else if (field === 'username') {
                fieldErrors.username = err.msg
              }
            }
          })
        } else if (typeof detail === 'string') {
          // Xử lý business logic errors
          if (detail.includes('Email đã tồn tại') || detail.toLowerCase().includes('email')) {
            fieldErrors.email = 'Email đã tồn tại'
          }
          if (detail.includes('Username đã tồn tại') || detail.toLowerCase().includes('username')) {
            fieldErrors.username = 'Username đã tồn tại'
          }
          if (detail.toLowerCase().includes('password') || detail.toLowerCase().includes('mật khẩu')) {
            fieldErrors.password = detail
          }
        }
        
        setApiErrors(fieldErrors)
        // Giữ modal mở để user có thể sửa lỗi
      },
    }
  )

  // Filter users based on current user's role + selected filters
  let visibleUsers = users || []
  if (currentUser?.role === 'management') {
    visibleUsers = visibleUsers.filter((u) => u.role === 'employee')
  }
  if (roleFilter !== 'all') {
    visibleUsers = visibleUsers.filter((u) => u.role === roleFilter)
  }
  if (statusFilter === 'active') {
    visibleUsers = visibleUsers.filter((u) => u.is_active)
  } else if (statusFilter === 'locked') {
    visibleUsers = visibleUsers.filter((u) => !u.is_active)
  }
  if (searchKeyword.trim()) {
    const kw = searchKeyword.trim().toLowerCase()
    visibleUsers = visibleUsers.filter((u) => {
      return (
        u.username.toLowerCase().includes(kw) ||
        (u.full_name || '').toLowerCase().includes(kw) ||
        u.email.toLowerCase().includes(kw) ||
        roleLabelMap[u.role].toLowerCase().includes(kw)
      )
    })
  }

  const sortedUsers = visibleUsers.slice().sort((a, b) => a.username.localeCompare(b.username))

  const openConfirm = (config: Omit<ConfirmState, 'open'>) => {
    setConfirm({ ...config, open: true })
  }

  const closeConfirm = () => {
    setConfirm((prev) => ({ ...prev, open: false, onConfirm: null }))
  }

  return (
    <div>
      {/* Alert */}
      {alert && (
        <div
          className={`mb-4 flex items-center justify-between rounded-lg border px-4 py-3 text-sm ${
            alert.type === 'success'
              ? 'border-green-200 bg-green-50 text-green-800'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {alert.type === 'success' ? (
              <CheckCircle2 size={16} className="flex-shrink-0" />
            ) : (
              <AlertTriangle size={16} className="flex-shrink-0" />
            )}
            <span>{alert.message}</span>
          </div>
          <button onClick={() => setAlert(null)} className="ml-3 text-xs text-gray-500 hover:text-gray-700">
            ✕
          </button>
        </div>
      )}

      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Quản lý Nhân viên</h1>
        </div>
        {currentUser && (currentUser.role === 'system' || currentUser.role === 'management') && (
          <button
            onClick={() => {
              setEditingUser(null)
              setIsCreateModalOpen(true)
            }}
            className="px-4 py-2 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700"
          >
            Thêm mới
          </button>
        )}
      </div>

      {/* Bộ lọc */}
      <div className="mb-4 flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-600">Lọc theo vai trò:</span>
          <select
            className="px-3 py-1.5 border rounded-lg text-xs bg-white text-gray-800"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as any)}
          >
            <option value="all">Tất cả</option>
            {currentUser?.role === 'system' && (
              <>
                <option value="system">System</option>
                <option value="management">Management</option>
              </>
            )}
            <option value="employee">Employee</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-600">Trạng thái:</span>
          <select
            className="px-3 py-1.5 border rounded-lg text-xs bg-white text-gray-800"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
          >
            <option value="all">Tất cả</option>
            <option value="active">Đang hoạt động</option>
            <option value="locked">Đã khóa</option>
          </select>
        </div>
        <div className="flex items-center gap-2 flex-1 min-w-[200px]">
          <span className="text-xs text-gray-600">Tìm kiếm:</span>
          <input
            type="text"
            placeholder="Nhập từ khóa (username, tên, email, vai trò)"
            className="flex-1 px-3 py-1.5 border rounded-lg text-xs bg-white text-gray-800"
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Username</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Họ tên</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Vai trò</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trạng thái</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Lương cơ bản</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Người tạo</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ngày tạo</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="px-6 py-4 text-center text-gray-500">
                    Đang tải...
                  </td>
                </tr>
              ) : sortedUsers.length > 0 ? (
                sortedUsers.map((user) => {
                  const roleLabel = roleLabelMap[user.role] || user.role
                  const roleColor = roleColorMap[user.role] || 'bg-gray-100 text-gray-800'
                  return (
                    <tr key={user.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium flex items-center gap-2">
                        <UserCircle2 size={18} className="text-gray-400" />
                        {user.username}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {user.full_name || <span className="text-gray-400 italic">Chưa cập nhật</span>}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm flex items-center gap-2">
                        <Mail size={16} className="text-gray-400" />
                        {user.email}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full ${roleColor}`}>
                          <Shield size={14} />
                          {roleLabel}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span
                          className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-full ${
                            user.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {user.is_active ? 'Đang hoạt động' : 'Đã khóa'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 font-medium">
                        {user.base_salary ? `${user.base_salary.toLocaleString('vi-VN')} đ` : <span className="text-gray-400 italic">Chưa cài đặt</span>}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {user.created_by || <span className="text-gray-400 italic">-</span>}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {new Date(user.created_at).toLocaleDateString('vi-VN', {
                          year: 'numeric',
                          month: '2-digit',
                          day: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right space-x-2">
                        {/* Quyền thao tác:
                            - System: quản lý manager + employee (không xóa system)
                            - Manager: quản lý employee
                         */}
                        {currentUser &&
                          ((currentUser.role === 'system' && user.role !== 'system') ||
                            (currentUser.role === 'management' && user.role === 'employee')) && (
                            <>
                              {/* Chỉnh sửa */}
                              <button
                                onClick={() => {
                                  setEditingUser(user)
                                  setIsCreateModalOpen(true)
                                }}
                                className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50 mr-1"
                                title="Chỉnh sửa"
                              >
                                <Pencil size={14} />
                              </button>
                              {/* Khóa / Mở khóa */}
                              <button
                                onClick={() => {
                                  const locking = user.is_active
                                  openConfirm({
                                    title: locking ? 'Xác nhận khóa tài khoản' : 'Xác nhận mở khóa tài khoản',
                                    message: `Bạn có chắc muốn ${locking ? 'khóa' : 'mở khóa'} user "${user.username}"?`,
                                    confirmLabel: locking ? 'Khóa tài khoản' : 'Mở khóa tài khoản',
                                    onConfirm: () => {
                                      updateUserMutation.mutate({
                                        id: user.id,
                                        data: { is_active: !user.is_active },
                                      })
                                      closeConfirm()
                                    },
                                  })
                                }}
                                className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50"
                                disabled={updateUserMutation.isLoading}
                              >
                                {user.is_active ? <Lock size={14} /> : <Unlock size={14} />}
                              </button>
                              {/* Xóa */}
                              <button
                                onClick={() => {
                                  openConfirm({
                                    title: 'Xác nhận xóa người dùng',
                                    message: `Bạn có chắc muốn xóa user "${user.username}"? Hành động này không thể hoàn tác.`,
                                    confirmLabel: 'Xóa',
                                    onConfirm: () => {
                                      deleteUserMutation.mutate(user.id)
                                      closeConfirm()
                                    },
                                  })
                                }}
                                className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-red-300 text-red-600 hover:bg-red-50"
                                disabled={deleteUserMutation.isLoading}
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={8} className="px-6 py-4 text-center text-gray-500">
                    Chưa có nhân viên nào
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={confirm.open}
        title={confirm.title}
        message={confirm.message}
        confirmLabel={confirm.confirmLabel}
        onClose={closeConfirm}
        onConfirm={() => confirm.onConfirm && confirm.onConfirm()}
      />

      {/* Modal thêm / chỉnh sửa người dùng */}
      {currentUser && (currentUser.role === 'system' || currentUser.role === 'management') && (
        <UserModal
          open={isCreateModalOpen}
          title={editingUser ? 'Chỉnh sửa người dùng' : 'Thêm nhân viên'}
          allowedRoles={currentUser.role === 'system' ? ['management', 'employee'] : ['employee']}
          initialData={
            editingUser
              ? {
                  username: editingUser.username,
                  email: editingUser.email,
                  full_name: editingUser.full_name,
                  role: editingUser.role,
                }
              : undefined
          }
          onClose={() => {
            setIsCreateModalOpen(false)
            setEditingUser(null)
            setApiErrors({})
          }}
          apiErrors={apiErrors}
          onSubmit={(data) => {
            // Clear previous errors
            setApiErrors({})
            
            if (editingUser) {
              // Chỉnh sửa user
              openConfirm({
                title: 'Xác nhận chỉnh sửa người dùng',
                message: `Bạn có chắc muốn cập nhật user "${editingUser.username}"?`,
                confirmLabel: 'Lưu thay đổi',
                onConfirm: () => {
                  updateUserMutation.mutate({
                    id: editingUser.id,
                    data: {
                      email: data.email,
                      full_name: data.full_name,
                      role: data.role,
                      password: data.password && data.password.trim() ? data.password : undefined,
                    },
                  })
                  closeConfirm()
                },
              })
            } else {
              // Thêm mới user
              openConfirm({
                title: 'Xác nhận thêm nhân viên',
                message: `Bạn có chắc muốn tạo user "${data.username}" với vai trò ${data.role.toUpperCase()}?`,
                confirmLabel: 'Thêm nhân viên',
                onConfirm: () => {
                  createUserMutation.mutate(data)
                  closeConfirm()
                },
              })
            }
          }}
        />
      )}
    </div>
  )
}

export default Employees

