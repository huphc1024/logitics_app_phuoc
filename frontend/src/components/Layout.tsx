import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Package,
  ArrowLeftRight,
  Warehouse,
  BarChart3,
  LogOut,
  User,
  Users,
  Clock,
  Settings,
  DollarSign,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

interface LayoutProps {
  children: React.ReactNode
}

const Layout = ({ children }: LayoutProps) => {
  const location = useLocation()
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const menuItems = [
    { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/products', icon: Package, label: 'Sản phẩm' },
    { path: '/transactions', icon: ArrowLeftRight, label: 'Xuất Nhập' },
    { path: '/warehouses', icon: Warehouse, label: 'Kho hàng' },
    { path: '/attendance', icon: Clock, label: 'Chấm công', roles: ['management', 'employee'] },
    { path: '/employees', icon: Users, label: 'Nhân viên', roles: ['system', 'management'] },
    { path: '/salary', icon: DollarSign, label: 'Quản lý Lương', roles: ['system'] },
    { path: '/salary/me', icon: DollarSign, label: 'Lương của tôi', roles: ['employee'] },
    { path: '/reports', icon: BarChart3, label: 'Báo cáo', roles: ['system', 'management'] },
    { path: '/settings/working-time', icon: Settings, label: 'Cài đặt Giờ làm việc', roles: ['system'] },
  ]

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const getRoleLabel = (role: string) => {
    const labels: Record<string, string> = {
      system: 'Quản trị hệ thống',
      management: 'Quản lý',
      employee: 'Nhân viên',
    }
    return labels[role] || role
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-64 bg-white shadow-lg flex flex-col">
        <div className="p-6">
          <h1 className="text-2xl font-bold text-primary-600">Logistics</h1>
          <p className="text-sm text-gray-500">Quản lý xuất nhập hàng</p>
        </div>
        <nav className="px-4 flex-1 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path
            
            // Check role permission
            if (item.roles && user && !item.roles.includes(user.role)) {
              return null
            }
            
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 mb-1 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-primary-50 text-primary-600 font-medium'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Icon size={20} />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>

        {/* User Info & Logout */}
        <div className="mt-auto p-4 border-t border-gray-200">
          <div className="flex items-center gap-3 mb-3 px-2">
            <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
              <User size={18} className="text-primary-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {user?.full_name || user?.username}
              </p>
              <p className="text-xs text-gray-500">{getRoleLabel(user?.role || '')}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <LogOut size={16} />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-64 p-8">
        {children}
      </main>
    </div>
  )
}

export default Layout
