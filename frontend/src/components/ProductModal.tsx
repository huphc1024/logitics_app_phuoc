import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { X } from 'lucide-react'
import { productApi, Product, ProductCreate, ProductUpdate } from '../api/products'

interface ProductModalProps {
  product?: Product | null
  onClose: () => void
  onSuccess: () => void
  initialCode?: string
}

const ProductModal = ({ product, onClose, onSuccess, initialCode }: ProductModalProps) => {
  const { register, handleSubmit, formState: { errors }, reset, setError, clearErrors } = useForm<ProductCreate | ProductUpdate>()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [apiErrors, setApiErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (product) {
      reset({
        name: product.name,
        description: product.description,
        unit: product.unit,
        category: product.category,
        min_stock: product.min_stock,
        max_stock: product.max_stock,
        unit_price: product.unit_price,
      })
    } else {
      const defaultValues: ProductCreate = {
        code: initialCode || '',
        name: '',
        description: '',
        unit: '',
        category: '',
        min_stock: 0,
        max_stock: 0,
        unit_price: 0,
      }
      reset(defaultValues)
    }
    setApiErrors({}) // Clear API errors when modal opens
  }, [product, reset, initialCode])

  const onSubmit = async (data: ProductCreate | ProductUpdate) => {
    setIsSubmitting(true)
    setApiErrors({}) // Clear previous errors
    clearErrors() // Clear form validation errors
    
    try {
      if (product) {
        await productApi.update(product.id, data as ProductUpdate)
      } else {
        await productApi.create(data as ProductCreate)
      }
      onSuccess()
    } catch (error: any) {
      const response = error?.response?.data
      const detail = response?.detail || 'Có lỗi xảy ra'
      
      // Parse error để map vào field tương ứng
      const fieldErrors: Record<string, string> = {}
      
      // Xử lý Pydantic validation errors (array format)
      if (Array.isArray(detail)) {
        detail.forEach((err: any) => {
          const field = err.loc?.[err.loc.length - 1]
          if (field && err.msg) {
            fieldErrors[field] = err.msg
            setError(field as any, { type: 'manual', message: err.msg })
          }
        })
      } else if (typeof detail === 'string') {
        // Xử lý business logic errors
        if (detail.includes('Mã sản phẩm đã tồn tại') || detail.toLowerCase().includes('mã sản phẩm')) {
          fieldErrors.code = 'Mã sản phẩm đã tồn tại'
          setError('code', { type: 'manual', message: 'Mã sản phẩm đã tồn tại' })
        }
      }
      
      setApiErrors(fieldErrors)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b">
          <h2 className="text-2xl font-bold">
            {product ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
          {!product && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Mã sản phẩm <span className="text-red-500">*</span>
              </label>
              <input
                {...register('code', { 
                  required: 'Mã sản phẩm là bắt buộc',
                  onChange: () => {
                    // Clear error when user types
                    if (errors.code || apiErrors.code) {
                      clearErrors('code')
                      setApiErrors((prev) => {
                        const newErrors = { ...prev }
                        delete newErrors.code
                        return newErrors
                      })
                    }
                  }
                })}
                className={`w-full px-3 py-2 bg-white text-gray-800 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
                  errors.code || apiErrors.code ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              <div className="min-h-[20px] mt-1">
                {(errors.code || apiErrors.code) && (
                  <p className="text-red-500 text-sm">{errors.code?.message || apiErrors.code}</p>
                )}
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tên sản phẩm <span className="text-red-500">*</span>
            </label>
            <input
              {...register('name', { required: 'Tên sản phẩm là bắt buộc' })}
              className="w-full px-3 py-2 bg-white text-gray-800 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
            {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
            <textarea
              {...register('description')}
              rows={3}
              className="w-full px-3 py-2 bg-white text-gray-800 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Đơn vị tính <span className="text-red-500">*</span>
              </label>
              <input
                {...register('unit', { required: 'Đơn vị tính là bắt buộc' })}
                className="w-full px-3 py-2 bg-white text-gray-800 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                placeholder="cái, kg, thùng..."
              />
              {errors.unit && <p className="text-red-500 text-sm mt-1">{errors.unit.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Loại hàng</label>
              <input
                {...register('category')}
                className="w-full px-3 py-2 bg-white text-gray-800 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tồn kho tối thiểu</label>
              <input
                type="number"
                {...register('min_stock', { valueAsNumber: true, min: 0 })}
                className="w-full px-3 py-2 bg-white text-gray-800 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tồn kho tối đa</label>
              <input
                type="number"
                {...register('max_stock', { valueAsNumber: true, min: 0 })}
                className="w-full px-3 py-2 bg-white text-gray-800 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Đơn giá</label>
              <input
                type="number"
                {...register('unit_price', { valueAsNumber: true, min: 0 })}
                className="w-full px-3 py-2 bg-white text-gray-800 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Đang lưu...' : product ? 'Cập nhật' : 'Tạo mới'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default ProductModal
