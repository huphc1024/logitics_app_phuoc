import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useAuth } from '../contexts/AuthContext'
import { LogIn, Eye, EyeOff } from 'lucide-react'

interface LoginForm {
  username: string
  password: string
}

const Login = () => {
  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>()
  const [error, setError] = useState<string>('')
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  // Redirect nếu đã đăng nhập
  if (isAuthenticated) {
    navigate('/')
    return null
  }

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true)
    setError('')
    try {
      console.log('Attempting login...', data.username)
      await login(data)
      console.log('Login successful')
      navigate('/')
    } catch (err: any) {
      console.error('Login error:', err)
      let errorMessage = 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.'
      
      if (err.response) {
        // Server responded with error
        errorMessage = err.response.data?.detail || errorMessage
      } else if (err.request) {
        // Request made but no response
        if (err.code === 'ECONNABORTED') {
          errorMessage = 'Kết nối quá lâu. Vui lòng kiểm tra kết nối mạng.'
        } else {
          errorMessage = 'Không thể kết nối đến server. Vui lòng kiểm tra backend có đang chạy không.'
        }
      } else {
        errorMessage = err.message || errorMessage
      }
      
      setError(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-primary-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-8">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-100 rounded-full mb-4">
            <LogIn className="text-primary-600" size={32} />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Đăng nhập</h1>
          <p className="text-gray-500 mt-2">Hệ thống quản lý xuất nhập hàng</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tên đăng nhập
            </label>
            <input
              {...register('username', { required: 'Vui lòng nhập tên đăng nhập' })}
              className="w-full px-3 py-2 bg-white text-gray-800 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="Nhập tên đăng nhập"
            />
            {errors.username && (
              <p className="text-red-500 text-sm mt-1">{errors.username.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Mật khẩu
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                {...register('password', { required: 'Vui lòng nhập mật khẩu' })}
                className="w-full px-3 py-2 pr-10 bg-white text-gray-800 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                placeholder="Nhập mật khẩu"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password && (
              <p className="text-red-500 text-sm mt-1">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-primary-600 text-white py-2 px-4 rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            {isLoading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <p className="text-xs text-gray-600 font-medium mb-2">Tài khoản mặc định:</p>
          <div className="text-xs text-gray-500 space-y-1">
            <p><strong>System:</strong> admin / admin123</p>
            <p><strong>Management:</strong> manager / manager123</p>
            <p><strong>Employee:</strong> employee / employee123</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login
