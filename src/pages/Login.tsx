import React, { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Eye, EyeOff, Mail, Lock, User, Sparkles } from 'lucide-react'
import { useAppStore } from '../store'
import { supabase } from '../lib/supabase'

type AuthMode = 'login' | 'register'

interface FormData {
  email: string
  password: string
  confirmPassword: string
  fullName: string
}

const Login: React.FC = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, setUser } = useAppStore()
  const [mode, setMode] = useState<AuthMode>('login')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [formData, setFormData] = useState<FormData>({
    email: '',
    password: '',
    confirmPassword: '',
    fullName: ''
  })

  // 如果用户已登录，重定向到首页
  useEffect(() => {
    if (user) {
      const from = location.state?.from?.pathname || '/'
      navigate(from, { replace: true })
    }
  }, [user, navigate, location])

  const handleInputChange = (field: keyof FormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    if (error) setError('')
  }

  const validateForm = (): boolean => {
    if (!formData.email.trim()) {
      setError('请输入邮箱地址')
      return false
    }
    
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      setError('请输入有效的邮箱地址')
      return false
    }
    
    if (!formData.password) {
      setError('请输入密码')
      return false
    }
    
    if (formData.password.length < 6) {
      setError('密码长度至少6位')
      return false
    }
    
    if (mode === 'register') {
      if (!formData.fullName.trim()) {
        setError('请输入姓名')
        return false
      }
      
      if (formData.password !== formData.confirmPassword) {
        setError('两次输入的密码不一致')
        return false
      }
    }
    
    return true
  }

  const handleLogin = async () => {
    if (!validateForm()) return
    
    setIsLoading(true)
    setError('')
    
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password
      })
      
      if (error) throw error
      
      if (data.user) {
        // 获取用户详细信息
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('*')
          .eq('id', data.user.id)
          .single()
        
        if (userError) {
          console.error('获取用户信息失败:', userError)
        }
        
        const userInfo = {
          id: data.user.id,
          email: data.user.email!,
          name: userData?.name || userData?.full_name || data.user.email!.split('@')[0],
          full_name: userData?.full_name || '',
          bio: userData?.bio || '',
          company: userData?.company || '',
          position: userData?.position || '',
          plan: userData?.plan || 'free',
          usage_count: userData?.usage_count || 0,
          created_at: data.user.created_at!,
          updated_at: userData?.updated_at || data.user.created_at!
        }
        
        setUser(userInfo)
        
        // 重定向到目标页面
        const from = location.state?.from?.pathname || '/'
        navigate(from, { replace: true })
      }
    } catch (error: any) {
      console.error('登录失败:', error)
      setError(error.message || '登录失败，请检查邮箱和密码')
    } finally {
      setIsLoading(false)
    }
  }

  const handleRegister = async () => {
    if (!validateForm()) return
    
    setIsLoading(true)
    setError('')
    
    try {
      const { data, error } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            full_name: formData.fullName
          }
        }
      })
      
      if (error) throw error
      
      if (data.user) {
        // 创建用户记录
        const { error: insertError } = await supabase
          .from('users')
          .insert({
            id: data.user.id,
            email: data.user.email!,
            name: formData.fullName,
            full_name: formData.fullName,
            created_at: new Date().toISOString()
          })
        
        if (insertError) {
          console.error('创建用户记录失败:', insertError)
        }
        
        const userInfo = {
          id: data.user.id,
          email: data.user.email!,
          name: formData.fullName || data.user.email!.split('@')[0],
          full_name: formData.fullName,
          bio: '',
          company: '',
          position: '',
          plan: 'free' as const,
          usage_count: 0,
          created_at: data.user.created_at!,
          updated_at: data.user.created_at!
        }
        
        setUser(userInfo)
        
        // 重定向到首页
        navigate('/', { replace: true })
      }
    } catch (error: any) {
      console.error('注册失败:', error)
      setError(error.message || '注册失败，请稍后重试')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (mode === 'login') {
      handleLogin()
    } else {
      handleRegister()
    }
  }

  const switchMode = () => {
    setMode(mode === 'login' ? 'register' : 'login')
    setError('')
    setFormData({
      email: '',
      password: '',
      confirmPassword: '',
      fullName: ''
    })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        {/* Logo和标题 */}
        <div className="text-center">
          <div className="mx-auto h-16 w-16 bg-blue-600 rounded-full flex items-center justify-center mb-4">
            <Sparkles className="h-8 w-8 text-white" />
          </div>
          <h2 className="text-3xl font-bold text-gray-900">
            {mode === 'login' ? '登录账户' : '创建账户'}
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            {mode === 'login' 
              ? '欢迎回来！请登录您的账户' 
              : '开始您的个性化内容创作之旅'
            }
          </p>
        </div>

        {/* 登录/注册表单 */}
        <div className="bg-white rounded-lg shadow-lg p-8">
          <form className="space-y-6" onSubmit={handleSubmit}>
            {/* 姓名字段（仅注册时显示） */}
            {mode === 'register' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  姓名
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => handleInputChange('fullName', e.target.value)}
                    className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="请输入您的姓名"
                  />
                </div>
              </div>
            )}

            {/* 邮箱字段 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                邮箱地址
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="请输入邮箱地址"
                />
              </div>
            </div>

            {/* 密码字段 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                密码
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                  className="block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="请输入密码"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5 text-gray-400" />
                  ) : (
                    <Eye className="h-5 w-5 text-gray-400" />
                  )}
                </button>
              </div>
            </div>

            {/* 确认密码字段（仅注册时显示） */}
            {mode === 'register' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  确认密码
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={formData.confirmPassword}
                    onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                    className="block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="请再次输入密码"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-5 w-5 text-gray-400" />
                    ) : (
                      <Eye className="h-5 w-5 text-gray-400" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* 错误信息 */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            {/* 提交按钮 */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-4 rounded-lg font-medium transition-colors flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  <span>{mode === 'login' ? '登录中...' : '注册中...'}</span>
                </>
              ) : (
                <span>{mode === 'login' ? '登录' : '注册'}</span>
              )}
            </button>

            {/* 模式切换 */}
            <div className="text-center">
              <button
                type="button"
                onClick={switchMode}
                className="text-blue-600 hover:text-blue-700 text-sm font-medium"
              >
                {mode === 'login' 
                  ? '还没有账户？立即注册' 
                  : '已有账户？立即登录'
                }
              </button>
            </div>
          </form>
        </div>

        {/* 返回首页链接 */}
        <div className="text-center">
          <Link 
            to="/" 
            className="text-gray-600 hover:text-gray-900 text-sm"
          >
            ← 返回首页
          </Link>
        </div>
      </div>
    </div>
  )
}

export default Login