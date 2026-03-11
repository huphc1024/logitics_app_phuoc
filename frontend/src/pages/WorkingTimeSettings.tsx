import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { Settings, Save, AlertCircle, CheckCircle2 } from 'lucide-react'
import { settingsApi, WorkingTimeSettings, WorkingTimeSettingsUpdate } from '../api/settings'

const WorkingTimeSettingsPage = () => {
  const queryClient = useQueryClient()
  const [formData, setFormData] = useState<WorkingTimeSettingsUpdate>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [successMessage, setSuccessMessage] = useState<string>('')

  const { data: settings, isLoading } = useQuery(
    'working-time-settings',
    settingsApi.getWorkingTime
  )

  const updateMutation = useMutation(
    (data: WorkingTimeSettingsUpdate) => settingsApi.updateWorkingTime(data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('working-time-settings')
        setSuccessMessage('Cập nhật cài đặt thành công!')
        setTimeout(() => setSuccessMessage(''), 3000)
        setErrors({})
      },
      onError: (error: any) => {
        const detail = error?.response?.data?.detail || 'Cập nhật thất bại'
        setErrors({ general: detail })
        setSuccessMessage('')
      }
    }
  )

  useEffect(() => {
    if (settings) {
      setFormData({
        working_start_time: settings.working_start_time,
        working_end_time: settings.working_end_time,
        late_threshold_minutes: settings.late_threshold_minutes,
        early_leave_threshold_minutes: settings.early_leave_threshold_minutes,
        working_days_per_week: settings.working_days_per_week,
      })
    }
  }, [settings])

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    // Validate time format (HH:mm)
    const timePattern = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/
    
    if (formData.working_start_time && !timePattern.test(formData.working_start_time)) {
      newErrors.working_start_time = 'Định dạng phải là HH:mm (ví dụ: 08:00)'
    }

    if (formData.working_end_time && !timePattern.test(formData.working_end_time)) {
      newErrors.working_end_time = 'Định dạng phải là HH:mm (ví dụ: 17:00)'
    }

    // Validate positive numbers
    if (formData.late_threshold_minutes !== undefined && formData.late_threshold_minutes < 0) {
      newErrors.late_threshold_minutes = 'Phải là số dương'
    }

    if (formData.early_leave_threshold_minutes !== undefined && formData.early_leave_threshold_minutes < 0) {
      newErrors.early_leave_threshold_minutes = 'Phải là số dương'
    }

    if (formData.working_days_per_week !== undefined) {
      if (formData.working_days_per_week < 1 || formData.working_days_per_week > 7) {
        newErrors.working_days_per_week = 'Phải từ 1 đến 7'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }

    updateMutation.mutate(formData)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-500">Đang tải...</div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
          <Settings size={28} />
          Cài đặt Giờ làm việc
        </h1>
      </div>

      {/* Success Message */}
      {successMessage && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          <CheckCircle2 size={16} />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Error Message */}
      {errors.general && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle size={16} />
          <span>{errors.general}</span>
        </div>
      )}

      <div className="bg-white rounded-lg shadow p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Working Start Time */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Giờ bắt đầu làm việc <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                className={`w-full px-3 py-2 border rounded-lg text-sm ${
                  errors.working_start_time ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="08:00"
                value={formData.working_start_time || ''}
                onChange={(e) => {
                  setFormData({ ...formData, working_start_time: e.target.value })
                  if (errors.working_start_time) {
                    setErrors({ ...errors, working_start_time: '' })
                  }
                }}
                pattern="^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$"
              />
              {errors.working_start_time && (
                <p className="text-red-500 text-xs mt-1">{errors.working_start_time}</p>
              )}
              <p className="text-gray-500 text-xs mt-1">Định dạng: HH:mm (ví dụ: 08:00)</p>
            </div>

            {/* Working End Time */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Giờ kết thúc làm việc <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                className={`w-full px-3 py-2 border rounded-lg text-sm ${
                  errors.working_end_time ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="17:00"
                value={formData.working_end_time || ''}
                onChange={(e) => {
                  setFormData({ ...formData, working_end_time: e.target.value })
                  if (errors.working_end_time) {
                    setErrors({ ...errors, working_end_time: '' })
                  }
                }}
                pattern="^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$"
              />
              {errors.working_end_time && (
                <p className="text-red-500 text-xs mt-1">{errors.working_end_time}</p>
              )}
              <p className="text-gray-500 text-xs mt-1">Định dạng: HH:mm (ví dụ: 17:00)</p>
            </div>

            {/* Late Threshold */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Số phút muộn cho phép <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                className={`w-full px-3 py-2 border rounded-lg text-sm ${
                  errors.late_threshold_minutes ? 'border-red-500' : 'border-gray-300'
                }`}
                value={formData.late_threshold_minutes ?? ''}
                onChange={(e) => {
                  setFormData({ 
                    ...formData, 
                    late_threshold_minutes: e.target.value ? parseInt(e.target.value) : undefined 
                  })
                  if (errors.late_threshold_minutes) {
                    setErrors({ ...errors, late_threshold_minutes: '' })
                  }
                }}
              />
              {errors.late_threshold_minutes && (
                <p className="text-red-500 text-xs mt-1">{errors.late_threshold_minutes}</p>
              )}
              <p className="text-gray-500 text-xs mt-1">Số phút muộn so với giờ bắt đầu</p>
            </div>

            {/* Early Leave Threshold */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Số phút về sớm cho phép <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                className={`w-full px-3 py-2 border rounded-lg text-sm ${
                  errors.early_leave_threshold_minutes ? 'border-red-500' : 'border-gray-300'
                }`}
                value={formData.early_leave_threshold_minutes ?? ''}
                onChange={(e) => {
                  setFormData({ 
                    ...formData, 
                    early_leave_threshold_minutes: e.target.value ? parseInt(e.target.value) : undefined 
                  })
                  if (errors.early_leave_threshold_minutes) {
                    setErrors({ ...errors, early_leave_threshold_minutes: '' })
                  }
                }}
              />
              {errors.early_leave_threshold_minutes && (
                <p className="text-red-500 text-xs mt-1">{errors.early_leave_threshold_minutes}</p>
              )}
              <p className="text-gray-500 text-xs mt-1">Số phút về sớm so với giờ kết thúc</p>
            </div>

            {/* Working Days Per Week */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Số ngày làm việc trong tuần <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                max="7"
                className={`w-full px-3 py-2 border rounded-lg text-sm ${
                  errors.working_days_per_week ? 'border-red-500' : 'border-gray-300'
                }`}
                value={formData.working_days_per_week ?? ''}
                onChange={(e) => {
                  setFormData({ 
                    ...formData, 
                    working_days_per_week: e.target.value ? parseInt(e.target.value) : undefined 
                  })
                  if (errors.working_days_per_week) {
                    setErrors({ ...errors, working_days_per_week: '' })
                  }
                }}
              />
              {errors.working_days_per_week && (
                <p className="text-red-500 text-xs mt-1">{errors.working_days_per_week}</p>
              )}
              <p className="text-gray-500 text-xs mt-1">Từ 1 đến 7 ngày</p>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="submit"
              disabled={updateMutation.isLoading}
              className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 flex items-center gap-2"
            >
              <Save size={18} />
              {updateMutation.isLoading ? 'Đang lưu...' : 'Lưu cài đặt'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default WorkingTimeSettingsPage
