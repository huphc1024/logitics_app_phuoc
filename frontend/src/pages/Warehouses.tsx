import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { Plus, MapPin, Phone, User } from 'lucide-react'
import { warehouseApi, Warehouse, WarehouseCreate } from '../api/warehouses'
import WarehouseModal from '../components/WarehouseModal'

const Warehouses = () => {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const queryClient = useQueryClient()

  const { data: warehouses, isLoading } = useQuery('warehouses', warehouseApi.getAll)

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Quản lý Kho hàng</h1>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700"
        >
          <Plus size={20} />
          Thêm kho mới
        </button>
      </div>

      {/* Warehouses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full text-center text-gray-500">Đang tải...</div>
        ) : warehouses && warehouses.length > 0 ? (
          warehouses.map((warehouse) => (
            <div key={warehouse.id} className="bg-white rounded-lg shadow p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-900">{warehouse.name}</h3>
                  <p className="text-sm text-gray-500">Mã: {warehouse.code}</p>
                </div>
              </div>

              {warehouse.address && (
                <div className="flex items-start gap-2 mb-3">
                  <MapPin className="text-gray-400 mt-0.5" size={18} />
                  <p className="text-sm text-gray-600">{warehouse.address}</p>
                </div>
              )}

              {warehouse.manager && (
                <div className="flex items-center gap-2 mb-3">
                  <User className="text-gray-400" size={18} />
                  <p className="text-sm text-gray-600">{warehouse.manager}</p>
                </div>
              )}

              {warehouse.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="text-gray-400" size={18} />
                  <p className="text-sm text-gray-600">{warehouse.phone}</p>
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="col-span-full text-center text-gray-500">Chưa có kho nào</div>
        )}
      </div>

      {isModalOpen && (
        <WarehouseModal
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => {
            queryClient.invalidateQueries('warehouses')
            setIsModalOpen(false)
          }}
        />
      )}
    </div>
  )
}

export default Warehouses
