import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useQuery } from 'react-query'
import { X } from 'lucide-react'
import { transactionApi, TransactionCreate } from '../api/transactions'
import { productApi } from '../api/products'

interface TransactionModalProps {
  type: 'import' | 'export'
  onClose: () => void
  onSuccess: () => void
}

const TransactionModal = ({ type, onClose, onSuccess }: TransactionModalProps) => {
  const { register, handleSubmit, formState: { errors }, watch, setValue } = useForm<TransactionCreate>()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const quantity = watch('quantity', 0)
  const unitPrice = watch('unit_price', 0)

  const { data: products } = useQuery('products', () => productApi.getAll({ limit: 1000 }))
  const selectedProductId = watch('product_id')

  useEffect(() => {
    if (selectedProductId && products) {
      const product = products.find(p => p.id === Number(selectedProductId))
      if (product) {
        setValue('unit_price', product.unit_price)
      }
    }
  }, [selectedProductId, products, setValue])

  const onSubmit = async (data: TransactionCreate) => {
    setIsSubmitting(true)
    try {
      if (type === 'import') {
        await transactionApi.import({ ...data, transaction_type: 'import' })
      } else {
        await transactionApi.export({ ...data, transaction_type: 'export' })
      }
      onSuccess()
    } catch (error: any) {
      alert('Có lỗi xảy ra: ' + (error.response?.data?.detail || error.message))
    } finally {
      setIsSubmitting(false)
    }
  }

  const totalAmount = quantity * unitPrice

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl">
        <div className="flex justify-between items-center p-6 border-b">
          <h2 className="text-2xl font-bold">
            {type === 'import' ? 'Nhập kho' : 'Xuất kho'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Sản phẩm <span className="text-red-500">*</span>
            </label>
            <select
              {...register('product_id', { required: 'Vui lòng chọn sản phẩm', valueAsNumber: true })}
              className="w-full px-3 py-2 bg-white text-gray-800 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="">-- Chọn sản phẩm --</option>
              {products?.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.code} - {product.name} (Tồn: {product.current_stock} {product.unit})
                </option>
              ))}
            </select>
            {errors.product_id && (
              <p className="text-red-500 text-sm mt-1">{errors.product_id.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Số lượng <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                {...register('quantity', {
                  required: 'Số lượng là bắt buộc',
                  valueAsNumber: true,
                  min: { value: 0.01, message: 'Số lượng phải lớn hơn 0' },
                })}
                className="w-full px-3 py-2 bg-white text-gray-800 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
              {errors.quantity && (
                <p className="text-red-500 text-sm mt-1">{errors.quantity.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Đơn giá <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                {...register('unit_price', {
                  required: 'Đơn giá là bắt buộc',
                  valueAsNumber: true,
                  min: { value: 0, message: 'Đơn giá phải >= 0' },
                })}
                className="w-full px-3 py-2 bg-white text-gray-800 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
              {errors.unit_price && (
                <p className="text-red-500 text-sm mt-1">{errors.unit_price.message}</p>
              )}
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex justify-between">
              <span className="font-medium">Thành tiền:</span>
              <span className="text-lg font-bold text-primary-600">
                {totalAmount.toLocaleString('vi-VN')} đ
              </span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Số chứng từ</label>
            <input
              {...register('reference_number')}
              className="w-full px-3 py-2 bg-white text-gray-800 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="PN001, PX001..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ghi chú</label>
            <textarea
              {...register('notes')}
              rows={3}
              className="w-full px-3 py-2 bg-white text-gray-800 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="Ghi chú về giao dịch..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Người tạo</label>
            <input
              {...register('created_by')}
              className="w-full px-3 py-2 bg-white text-gray-800 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="Tên người tạo..."
            />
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
              className={`px-4 py-2 text-white rounded-lg hover:opacity-90 disabled:opacity-50 ${
                type === 'import' ? 'bg-green-600' : 'bg-red-600'
              }`}
            >
              {isSubmitting ? 'Đang xử lý...' : type === 'import' ? 'Nhập kho' : 'Xuất kho'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default TransactionModal
