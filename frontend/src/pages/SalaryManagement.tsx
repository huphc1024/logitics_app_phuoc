import { useState } from 'react'
import { useQuery, useQueryClient, useMutation } from 'react-query'
import { DollarSign, Plus, Edit2, Trash2, Calculator, Save, X } from 'lucide-react'
import { salaryApi, SalaryWithUser, SalaryCreate, SalaryCalculateRequest } from '../api/salary'
import { authApi } from '../api/auth'
import { useAuth } from '../contexts/AuthContext'
import ConfirmDialog from '../components/ConfirmDialog'
import { format } from 'date-fns'

const SalaryManagement = () => {
  const { user: currentUser } = useAuth()
  const queryClient = useQueryClient()
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'))
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editForm, setEditForm] = useState({ bonus: 0, deduction: 0, final_salary: 0, note: '' })
  const [showCalculateModal, setShowCalculateModal] = useState(false)
  const [calculateForm, setCalculateForm] = useState({ user_id: 0, base_salary: 0, bonus: 0, deduction: 0 })
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null)

  // Get all users for dropdown
  const { data: users, isLoading: loadingUsers } = useQuery('users', () => authApi.getUsers())

  // Get salaries
  const { data: salaries, isLoading } = useQuery(
    ['salaries', selectedMonth],
    () => salaryApi.getAll({ salary_month: selectedMonth }),
    { enabled: currentUser?.role === 'system' }
  )

  // Update mutation
  const updateMutation = useMutation(
    (data: { id: number; bonus: number; deduction: number; final_salary: number; note: string }) =>
      salaryApi.update(data.id, {
        bonus: data.bonus,
        deduction: data.deduction,
        final_salary: data.final_salary,
        note: data.note
      }),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['salaries'])
        setEditingId(null)
      }
    }
  )

  // Calculate mutation
  const calculateMutation = useMutation(
    (data: SalaryCalculateRequest) => salaryApi.calculate(data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['salaries'])
        setShowCalculateModal(false)
        setCalculateForm({ user_id: 0, base_salary: 0, bonus: 0, deduction: 0 })
      }
    }
  )

  // Delete mutation
  const deleteMutation = useMutation((id: number) => salaryApi.delete(id), {
    onSuccess: () => {
      queryClient.invalidateQueries(['salaries'])
      setShowDeleteDialog(false)
      setDeleteTarget(null)
    }
  })

  const handleEdit = (salary: SalaryWithUser) => {
    setEditingId(salary.id)
    setEditForm({
      bonus: salary.bonus,
      deduction: salary.deduction,
      final_salary: salary.final_salary,
      note: salary.note || ''
    })
  }

  const handleSave = () => {
    if (editingId) {
      updateMutation.mutate({
        id: editingId,
        ...editForm
      })
    }
  }

  const handleCancel = () => {
    setEditingId(null)
    setEditForm({ bonus: 0, deduction: 0, final_salary: 0, note: '' })
  }

  const handleCalculate = () => {
    if (calculateForm.user_id) {
      // Lấy base_salary từ user nếu không nhập
      const selectedUser = users?.find(u => u.id === calculateForm.user_id)
      const baseSalary = calculateForm.base_salary > 0 
        ? calculateForm.base_salary 
        : (selectedUser?.base_salary || 0)
      
      if (baseSalary <= 0) {
        alert('Vui lòng nhập lương cơ bản hoặc cài đặt lương cơ bản cho nhân viên')
        return
      }
      
      calculateMutation.mutate({
        user_id: calculateForm.user_id,
        salary_month: selectedMonth,
        base_salary: baseSalary,
        bonus: calculateForm.bonus,
        deduction: calculateForm.deduction
      })
    }
  }

  const handleDelete = (id: number) => {
    setDeleteTarget(id)
    setShowDeleteDialog(true)
  }

  const confirmDelete = () => {
    if (deleteTarget) {
      deleteMutation.mutate(deleteTarget)
    }
  }

  if (currentUser?.role !== 'system') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Không có quyền truy cập</h2>
          <p className="text-gray-500">Chỉ SYSTEM mới có quyền quản lý lương.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
          <DollarSign size={32} />
          Quản lý Lương
        </h1>
        <button
          onClick={() => setShowCalculateModal(true)}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
        >
          <Calculator size={18} />
          Tính lương
        </button>
      </div>

      {/* Filter */}
      <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-100">
        <div className="flex items-center gap-4">
          <label className="text-sm font-medium text-gray-700">Tháng:</label>
          <input
            type="month"
            className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
          />
        </div>
      </div>

      {/* Calculate Modal */}
      {showCalculateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-semibold mb-4">Tính lương</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nhân viên *</label>
                {loadingUsers ? (
                  <div className="px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-500">
                    Đang tải danh sách nhân viên...
                  </div>
                ) : (
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                    value={calculateForm.user_id}
                    onChange={(e) => {
                      const userId = parseInt(e.target.value) || 0
                      const selectedUser = users?.find(u => u.id === userId)
                      setCalculateForm({ 
                        ...calculateForm, 
                        user_id: userId,
                        base_salary: selectedUser?.base_salary || 0
                      })
                    }}
                  >
                    <option value="0">Chọn nhân viên</option>
                    {users && users.length > 0 ? (
                      users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.full_name || u.username} ({u.role === 'employee' ? 'Nhân viên' : u.role === 'management' ? 'Quản lý' : 'System'})
                        </option>
                      ))
                    ) : (
                      <option value="0" disabled>Không có nhân viên</option>
                    )}
                  </select>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Lương cơ bản *
                  {calculateForm.user_id > 0 && (() => {
                    const selectedUser = users?.find(u => u.id === calculateForm.user_id)
                    if (selectedUser?.base_salary) {
                      return (
                        <span className="text-xs text-gray-500 ml-2 font-normal">
                          (Đã cài: {selectedUser.base_salary.toLocaleString('vi-VN')} đ)
                        </span>
                      )
                    }
                    return (
                      <span className="text-xs text-orange-500 ml-2 font-normal">
                        (Chưa cài đặt - vui lòng nhập)
                      </span>
                    )
                  })()}
                </label>
                <input
                  type="number"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                  value={calculateForm.base_salary}
                  onChange={(e) => setCalculateForm({ ...calculateForm, base_salary: parseFloat(e.target.value) || 0 })}
                  min="0"
                  step="1000"
                  placeholder="Nhập lương cơ bản"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Thưởng</label>
                <input
                  type="number"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  value={calculateForm.bonus}
                  onChange={(e) => setCalculateForm({ ...calculateForm, bonus: parseFloat(e.target.value) || 0 })}
                  min="0"
                  step="1000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Khấu trừ</label>
                <input
                  type="number"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  value={calculateForm.deduction}
                  onChange={(e) => setCalculateForm({ ...calculateForm, deduction: parseFloat(e.target.value) || 0 })}
                  min="0"
                  step="1000"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowCalculateModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Hủy
              </button>
              <button
                onClick={handleCalculate}
                disabled={calculateMutation.isLoading || !calculateForm.user_id || calculateForm.base_salary <= 0}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {calculateMutation.isLoading ? 'Đang tính...' : 'Tính lương'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nhân viên</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Vai trò</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Lương cơ bản</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Thưởng</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Khấu trừ</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Lương cuối</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-4 text-center text-gray-500">
                    Đang tải...
                  </td>
                </tr>
              ) : salaries && salaries.length > 0 ? (
                salaries.map((salary) => (
                  <tr key={salary.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {salary.user_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {salary.user_role === 'employee' ? 'Nhân viên' : salary.user_role === 'management' ? 'Quản lý' : 'System'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {salary.base_salary.toLocaleString('vi-VN')} đ
                    </td>
                    {editingId === salary.id ? (
                      <>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <input
                            type="number"
                            className="w-24 px-2 py-1 border border-gray-300 rounded text-sm"
                            value={editForm.bonus}
                            onChange={(e) => setEditForm({ ...editForm, bonus: parseFloat(e.target.value) || 0 })}
                            min="0"
                            step="1000"
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <input
                            type="number"
                            className="w-24 px-2 py-1 border border-gray-300 rounded text-sm"
                            value={editForm.deduction}
                            onChange={(e) => setEditForm({ ...editForm, deduction: parseFloat(e.target.value) || 0 })}
                            min="0"
                            step="1000"
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <input
                            type="number"
                            className="w-24 px-2 py-1 border border-gray-300 rounded text-sm"
                            value={editForm.final_salary}
                            onChange={(e) => setEditForm({ ...editForm, final_salary: parseFloat(e.target.value) || 0 })}
                            min="0"
                            step="1000"
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={handleSave}
                              className="text-green-600 hover:text-green-700"
                              title="Lưu"
                            >
                              <Save size={18} />
                            </button>
                            <button
                              onClick={handleCancel}
                              className="text-red-600 hover:text-red-700"
                              title="Hủy"
                            >
                              <X size={18} />
                            </button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {salary.bonus.toLocaleString('vi-VN')} đ
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {salary.deduction.toLocaleString('vi-VN')} đ
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {salary.final_salary.toLocaleString('vi-VN')} đ
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleEdit(salary)}
                              className="text-blue-600 hover:text-blue-700"
                              title="Chỉnh sửa"
                            >
                              <Edit2 size={18} />
                            </button>
                            <button
                              onClick={() => handleDelete(salary.id)}
                              className="text-red-600 hover:text-red-700"
                              title="Xóa"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-4 text-center text-gray-500">
                    Chưa có dữ liệu lương cho tháng này
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={confirmDelete}
        title="Xác nhận xóa"
        message="Bạn có chắc chắn muốn xóa bản ghi lương này?"
      />
    </div>
  )
}

export default SalaryManagement
