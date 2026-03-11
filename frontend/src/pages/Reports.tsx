import { useQuery } from 'react-query'
import { AlertTriangle, CheckCircle, XCircle } from 'lucide-react'
import { reportApi } from '../api/reports'

const Reports = () => {
  const { data: stockReport, isLoading } = useQuery('stock-report', () =>
    reportApi.getStockReport()
  )

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'OUT':
        return <XCircle className="text-red-500" size={20} />
      case 'LOW':
        return <AlertTriangle className="text-orange-500" size={20} />
      case 'OVER':
        return <AlertTriangle className="text-yellow-500" size={20} />
      default:
        return <CheckCircle className="text-green-500" size={20} />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'OUT':
        return 'bg-red-50 border-red-200'
      case 'LOW':
        return 'bg-orange-50 border-orange-200'
      case 'OVER':
        return 'bg-yellow-50 border-yellow-200'
      default:
        return 'bg-green-50 border-green-200'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'OUT':
        return 'Hết hàng'
      case 'LOW':
        return 'Tồn kho thấp'
      case 'OVER':
        return 'Vượt tồn kho'
      default:
        return 'Bình thường'
    }
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Báo cáo Tồn kho</h1>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-sm text-gray-500">Tổng sản phẩm</p>
          <p className="text-2xl font-bold">{stockReport?.length || 0}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-sm text-gray-500">Bình thường</p>
          <p className="text-2xl font-bold text-green-600">
            {stockReport?.filter((r) => r.status === 'OK').length || 0}
          </p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-sm text-gray-500">Tồn kho thấp</p>
          <p className="text-2xl font-bold text-orange-600">
            {stockReport?.filter((r) => r.status === 'LOW').length || 0}
          </p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-sm text-gray-500">Hết hàng</p>
          <p className="text-2xl font-bold text-red-600">
            {stockReport?.filter((r) => r.status === 'OUT').length || 0}
          </p>
        </div>
      </div>

      {/* Stock Report Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Mã SP</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tên SP</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tồn kho</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tối thiểu</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tối đa</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-center text-gray-500">
                    Đang tải...
                  </td>
                </tr>
              ) : stockReport && stockReport.length > 0 ? (
                stockReport.map((report) => (
                  <tr
                    key={report.product_id}
                    className={`hover:bg-gray-50 border-l-4 ${getStatusColor(report.status)}`}
                  >
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      {report.product_code}
                    </td>
                    <td className="px-6 py-4 text-sm">{report.product_name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {report.current_stock} {report.unit}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {report.min_stock > 0 ? `${report.min_stock} ${report.unit}` : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {report.max_stock > 0 ? `${report.max_stock} ${report.unit}` : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(report.status)}
                        <span className="text-sm font-medium">{getStatusText(report.status)}</span>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-center text-gray-500">
                    Không có dữ liệu
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default Reports
