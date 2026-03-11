import { useState } from 'react'
import { useQuery } from 'react-query'
import { DollarSign, Calendar } from 'lucide-react'
import { salaryApi, Salary } from '../api/salary'
import { useAuth } from '../contexts/AuthContext'
import { format, parseISO } from 'date-fns'

const MySalary = () => {
  const { user: currentUser } = useAuth()
  const [selectedMonth, setSelectedMonth] = useState<string>('')

  const { data: salaries, isLoading } = useQuery(
    ['my-salary', selectedMonth],
    () => salaryApi.getMySalary(selectedMonth || undefined),
    { enabled: currentUser?.role === 'employee' }
  )

  if (currentUser?.role !== 'employee') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Không có quyền truy cập</h2>
          <p className="text-gray-500">Chỉ nhân viên mới có thể xem lương của mình.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
          <DollarSign size={32} />
          Lương của tôi
        </h1>
      </div>

      {/* Filter */}
      <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-100">
        <div className="flex items-center gap-4">
          <Calendar size={18} className="text-gray-400" />
          <label className="text-sm font-medium text-gray-700">Tháng:</label>
          <input
            type="month"
            className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
          />
          {selectedMonth && (
            <button
              onClick={() => setSelectedMonth('')}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              Xóa bộ lọc
            </button>
          )}
        </div>
      </div>

      {/* Salary List */}
      {isLoading ? (
        <div className="bg-white rounded-lg shadow-sm p-8 text-center text-gray-500">
          Đang tải...
        </div>
      ) : salaries && salaries.length > 0 ? (
        <div className="space-y-4">
          {salaries.map((salary) => (
            <div key={salary.id} className="bg-white rounded-lg shadow-sm p-6 border border-gray-100">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900">
                  Tháng {format(parseISO(salary.salary_month + '-01'), 'MM/yyyy')}
                </h2>
                <span className="text-2xl font-bold text-green-600">
                  {salary.final_salary.toLocaleString('vi-VN')} đ
                </span>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                <div>
                  <p className="text-sm text-gray-500">Lương cơ bản</p>
                  <p className="text-lg font-medium text-gray-900">
                    {salary.base_salary.toLocaleString('vi-VN')} đ
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Thưởng</p>
                  <p className="text-lg font-medium text-green-600">
                    +{salary.bonus.toLocaleString('vi-VN')} đ
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Khấu trừ</p>
                  <p className="text-lg font-medium text-red-600">
                    -{salary.deduction.toLocaleString('vi-VN')} đ
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Ngày tạo</p>
                  <p className="text-sm text-gray-600">
                    {format(parseISO(salary.created_at), 'dd/MM/yyyy')}
                  </p>
                </div>
              </div>

              {salary.note && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <p className="text-sm text-gray-500">Ghi chú:</p>
                  <p className="text-sm text-gray-700">{salary.note}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm p-8 text-center text-gray-500">
          {selectedMonth ? 'Không có dữ liệu lương cho tháng đã chọn' : 'Chưa có dữ liệu lương'}
        </div>
      )}
    </div>
  )
}

export default MySalary
