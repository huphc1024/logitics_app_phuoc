import { useRef, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { Plus, Search, Edit, Trash2, Barcode } from 'lucide-react'
import { productApi, Product } from '../api/products'
import ProductModal from '../components/ProductModal'

const Products = () => {
  const [searchTerm, setSearchTerm] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [scanCode, setScanCode] = useState('')
  const scanInputRef = useRef<HTMLInputElement | null>(null)

  const queryClient = useQueryClient()

  const { data: products, isLoading } = useQuery(
    ['products', searchTerm],
    () => productApi.getAll({ search: searchTerm || undefined, limit: 1000 })
  )

  const deleteMutation = useMutation(productApi.delete, {
    onSuccess: () => {
      queryClient.invalidateQueries('products')
    },
  })

  const handleEdit = (product: Product) => {
    setEditingProduct(product)
    setIsModalOpen(true)
  }

  const handleDelete = async (id: number) => {
    if (confirm('Bạn có chắc chắn muốn xóa sản phẩm này?')) {
      await deleteMutation.mutateAsync(id)
    }
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingProduct(null)
  }

  const getStockStatus = (product: Product) => {
    if (product.current_stock <= 0) return { label: 'Hết hàng', color: 'bg-red-100 text-red-800' }
    if (product.min_stock > 0 && product.current_stock < product.min_stock) {
      return { label: 'Tồn kho thấp', color: 'bg-orange-100 text-orange-800' }
    }
    if (product.max_stock > 0 && product.current_stock > product.max_stock) {
      return { label: 'Vượt tồn kho', color: 'bg-yellow-100 text-yellow-800' }
    }
    return { label: 'Bình thường', color: 'bg-green-100 text-green-800' }
  }

  return (
    <div>
      <div className="flex flex-col gap-4 mb-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Quản lý Sản phẩm</h1>
          <p className="text-sm text-gray-500 mt-1">
            Có thể dùng máy quét mã vạch để tìm nhanh hoặc thêm mới sản phẩm.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Tìm theo tên hoặc mã sản phẩm..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white text-gray-800 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
            />
          </div>
          <div className="relative flex-1">
            <Barcode className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input
              ref={scanInputRef}
              type="text"
              placeholder="Quét mã vạch / nhập mã sản phẩm rồi nhấn Enter"
              value={scanCode}
              onChange={(e) => setScanCode(e.target.value)}
              onKeyDown={async (e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  const code = scanCode.trim()
                  if (!code) return
                  try {
                    const product = await productApi.getByCode(code)
                    setEditingProduct(product)
                    setIsModalOpen(true)
                  } catch {
                    // Không tìm thấy -> mở form tạo mới với mã đã quét
                    setEditingProduct(null)
                    setIsModalOpen(true)
                  } finally {
                    setScanCode('')
                  }
                }
              }}
              className="w-full pl-9 pr-3 py-2 bg-white text-gray-800 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
            />
          </div>
          <button
            onClick={() => {
              setEditingProduct(null)
              setIsModalOpen(true)
            }}
            className="flex items-center justify-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 text-sm whitespace-nowrap"
          >
            <Plus size={18} />
            Thêm sản phẩm
          </button>
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Mã</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tên</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Loại</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tồn kho</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Đơn giá</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trạng thái</th>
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
              ) : products && products.length > 0 ? (
                products.map((product) => {
                  const status = getStockStatus(product)
                  return (
                    <tr key={product.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">{product.code}</td>
                      <td className="px-6 py-4 text-sm">{product.name}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">{product.category || '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {product.current_stock} {product.unit}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {product.unit_price.toLocaleString('vi-VN')} đ
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs rounded-full ${status.color}`}>
                          {status.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEdit(product)}
                            className="text-primary-600 hover:text-primary-800"
                          >
                            <Edit size={18} />
                          </button>
                          <button
                            onClick={() => handleDelete(product.id)}
                            className="text-red-600 hover:text-red-800"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-4 text-center text-gray-500">
                    Không có sản phẩm nào
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <ProductModal
          product={editingProduct}
          initialCode={scanCode || undefined}
          onClose={handleCloseModal}
          onSuccess={() => {
            queryClient.invalidateQueries('products')
            handleCloseModal()
          }}
        />
      )}
    </div>
  )
}

export default Products
