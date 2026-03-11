import { useState, useEffect } from 'react'
import { X, Eye, EyeOff } from 'lucide-react'
import type { UserCreatePayload, UserRole } from '../api/auth'

interface UserModalProps {
  open: boolean
  title: string
  allowedRoles: UserRole[]
  initialData?: Partial<UserCreatePayload>
  onSubmit: (data: UserCreatePayload) => void
  onClose: () => void
  onError?: (error: string) => void
  apiErrors?: Record<string, string> // Errors from backend API
}

const UserModal = ({ open, title, allowedRoles, initialData, onSubmit, onClose, onError, apiErrors }: UserModalProps) => {
  const [form, setForm] = useState<UserCreatePayload>({
    username: '',
    email: '',
    full_name: '',
    password: '',
    role: 'employee',
    base_salary: 0,
  })
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const isEditMode = !!initialData?.username

  // Track previous open state to detect when modal is freshly opened
  const [prevOpen, setPrevOpen] = useState(false)

  useEffect(() => {
    // Chỉ reset form khi modal vừa mở (từ closed -> open), không reset khi đã mở và có error
    if (open && !prevOpen) {
      setForm({
        username: initialData?.username || '',
        email: initialData?.email || '',
        full_name: initialData?.full_name || '',
        password: '',
        role: (initialData?.role as UserRole) || allowedRoles[0] || 'employee',
        base_salary: initialData?.base_salary || 0,
      })
      setErrors({}) // Clear errors when modal opens fresh
    }
    setPrevOpen(open)
  }, [open, initialData, allowedRoles, prevOpen])

  // Merge API errors into local errors
  useEffect(() => {
    if (apiErrors) {
      setErrors((prev) => ({ ...prev, ...apiErrors }))
    }
  }, [apiErrors])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
      <div className="w-full max-w-lg rounded-lg bg-white shadow-lg">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={16} />
          </button>
        </div>
        <div className="px-4 py-4 space-y-3 min-h-[400px]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Username đăng nhập {!isEditMode && <span className="text-red-500">*</span>}
              </label>
              <input
                type="text"
                className={`w-full px-3 py-2 border rounded-lg text-sm bg-white text-gray-800 ${
                  errors.username ? 'border-red-500' : ''
                }`}
                value={form.username}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, username: e.target.value }))
                  if (errors.username) setErrors((prev) => ({ ...prev, username: '' }))
                }}
                disabled={isEditMode}
              />
              <div className="min-h-[20px] mt-1">
                {errors.username && (
                  <p className="text-red-500 text-xs">{errors.username}</p>
                )}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Họ tên</label>
              <input
                type="text"
                className="w-full px-3 py-2 border rounded-lg text-sm bg-white text-gray-800"
                value={form.full_name || ''}
                onChange={(e) => setForm((prev) => ({ ...prev, full_name: e.target.value }))}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                className={`w-full px-3 py-2 border rounded-lg text-sm bg-white text-gray-800 ${
                  errors.email ? 'border-red-500' : ''
                }`}
                value={form.email}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, email: e.target.value }))
                  if (errors.email) setErrors((prev) => ({ ...prev, email: '' }))
                }}
              />
              <div className="min-h-[20px] mt-1">
                {errors.email && (
                  <p className="text-red-500 text-xs">{errors.email}</p>
                )}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Mật khẩu {!isEditMode && <span className="text-red-500">*</span>}
                {isEditMode && <span className="text-gray-400 text-xs ml-1">(để trống nếu không đổi)</span>}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className={`w-full px-3 py-2 pr-10 border rounded-lg text-sm bg-white text-gray-800 ${
                    errors.password ? 'border-red-500' : ''
                  }`}
                  value={form.password}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, password: e.target.value }))
                    if (errors.password) setErrors((prev) => ({ ...prev, password: '' }))
                  }}
                  placeholder={isEditMode ? 'Để trống nếu không đổi mật khẩu' : ''}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <div className="min-h-[20px] mt-1">
                {errors.password && (
                  <p className="text-red-500 text-xs">{errors.password}</p>
                )}
              </div>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Vai trò</label>
            <select
              className="w-full px-3 py-2 border rounded-lg text-sm bg-white text-gray-800"
              value={form.role}
              onChange={(e) => setForm((prev) => ({ ...prev, role: e.target.value as UserRole }))}
            >
              {allowedRoles.map((role) => (
                <option key={role} value={role}>
                  {role === 'system'
                    ? 'Quản trị hệ thống'
                    : role === 'management'
                    ? 'Quản lý (MANAGEMENT)'
                    : 'Nhân viên (EMPLOYEE)'}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Lương cơ bản (VNĐ)</label>
            <input
              type="number"
              className="w-full px-3 py-2 border rounded-lg text-sm bg-white text-gray-800"
              value={form.base_salary || 0}
              onChange={(e) => setForm((prev) => ({ ...prev, base_salary: parseFloat(e.target.value) || 0 }))}
              min="0"
              step="1000"
              placeholder="0"
            />
            <p className="text-xs text-gray-500 mt-1">Lương cơ bản hàng tháng của nhân viên</p>
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t px-4 py-3">
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-medium text-gray-700 rounded-md border border-gray-300 hover:bg-gray-50"
          >
            Hủy
          </button>
          <button
            onClick={() => {
              const newErrors: Record<string, string> = {}
              
              // Frontend validation: check required fields và format
              if (!isEditMode && !form.username.trim()) {
                newErrors.username = 'Vui lòng nhập username'
              } else if (!isEditMode && form.username.trim().length < 1) {
                newErrors.username = 'Username không được để trống'
              }
              
              if (!form.email.trim()) {
                newErrors.email = 'Vui lòng nhập email'
              } else {
                // Validate email format
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
                if (!emailRegex.test(form.email.trim())) {
                  newErrors.email = 'Email không hợp lệ'
                }
              }
              
              if (!isEditMode && !form.password.trim()) {
                newErrors.password = 'Vui lòng nhập mật khẩu'
              } else if (form.password.trim() && form.password.trim().length < 6) {
                newErrors.password = 'Mật khẩu phải có ít nhất 6 ký tự'
              }
              
              if (Object.keys(newErrors).length > 0) {
                setErrors(newErrors)
                return
              }
              
              // Clear errors trước khi submit, backend sẽ validate và trả về errors nếu có
              // Nhưng giữ lại form data để user có thể chỉnh sửa nếu có lỗi
              setErrors({})
              onSubmit(form)
            }}
            className="px-3 py-1.5 text-xs font-medium text-white rounded-md bg-primary-600 hover:bg-primary-700"
          >
            Lưu
          </button>
        </div>
      </div>
    </div>
  )
}

export default UserModal

