import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Products from './pages/Products'
import Transactions from './pages/Transactions'
import Reports from './pages/Reports'
import Warehouses from './pages/Warehouses'
import Employees from './pages/Employees'
import Attendance from './pages/Attendance'
import WorkingTimeSettings from './pages/WorkingTimeSettings'
import SalaryManagement from './pages/SalaryManagement'
import MySalary from './pages/MySalary'

// Protected Route Component
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">Đang tải...</div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

// Role-based Protected Route
const RoleProtectedRoute = ({ 
  children, 
  allowedRoles 
}: { 
  children: React.ReactNode
  allowedRoles: string[]
}) => {
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">Đang tải...</div>
      </div>
    )
  }

  if (!user || !allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Không có quyền truy cập</h2>
          <p className="text-gray-500">Bạn không có quyền truy cập trang này.</p>
        </div>
      </div>
    )
  }

  return <>{children}</>
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout>
              <Dashboard />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/products"
        element={
          <ProtectedRoute>
            <Layout>
              <Products />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/transactions"
        element={
          <ProtectedRoute>
            <Layout>
              <Transactions />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/warehouses"
        element={
          <ProtectedRoute>
            <Layout>
              <Warehouses />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/reports"
        element={
          <ProtectedRoute>
            <RoleProtectedRoute allowedRoles={['system', 'management']}>
              <Layout>
                <Reports />
              </Layout>
            </RoleProtectedRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/employees"
        element={
          <ProtectedRoute>
            <RoleProtectedRoute allowedRoles={['system', 'management']}>
              <Layout>
                <Employees />
              </Layout>
            </RoleProtectedRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/attendance"
        element={
          <ProtectedRoute>
            <RoleProtectedRoute allowedRoles={['management', 'employee']}>
              <Layout>
                <Attendance />
              </Layout>
            </RoleProtectedRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings/working-time"
        element={
          <ProtectedRoute>
            <RoleProtectedRoute allowedRoles={['system']}>
              <Layout>
                <WorkingTimeSettings />
              </Layout>
            </RoleProtectedRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/salary"
        element={
          <ProtectedRoute>
            <RoleProtectedRoute allowedRoles={['system']}>
              <Layout>
                <SalaryManagement />
              </Layout>
            </RoleProtectedRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/salary/me"
        element={
          <ProtectedRoute>
            <RoleProtectedRoute allowedRoles={['employee']}>
              <Layout>
                <MySalary />
              </Layout>
            </RoleProtectedRoute>
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  )
}

export default App
