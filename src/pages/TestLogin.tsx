import React, { useState } from 'react'
import { supabase } from '../lib/supabase'

const TestLogin: React.FC = () => {
  const [email, setEmail] = useState('test@example.com')
  const [password, setPassword] = useState('123456')
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  const testConnection = async () => {
    setLoading(true)
    try {
      // 测试基本连接
      const { data, error } = await supabase.auth.getSession()
      setResult({
        type: 'connection',
        success: !error,
        data,
        error: error?.message
      })
    } catch (err: any) {
      setResult({
        type: 'connection',
        success: false,
        error: err.message
      })
    } finally {
      setLoading(false)
    }
  }

  const testLogin = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      })
      
      setResult({
        type: 'login',
        success: !error,
        data,
        error: error?.message
      })
    } catch (err: any) {
      setResult({
        type: 'login',
        success: false,
        error: err.message
      })
    } finally {
      setLoading(false)
    }
  }

  const testRegister = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password
      })
      
      setResult({
        type: 'register',
        success: !error,
        data,
        error: error?.message
      })
    } catch (err: any) {
      setResult({
        type: 'register',
        success: false,
        error: err.message
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-lg p-6">
        <h1 className="text-2xl font-bold mb-6">Supabase 认证测试</h1>
        
        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-sm font-medium mb-2">邮箱</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">密码</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
        </div>

        <div className="space-x-4 mb-6">
          <button
            onClick={testConnection}
            disabled={loading}
            className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:opacity-50"
          >
            测试连接
          </button>
          
          <button
            onClick={testLogin}
            disabled={loading}
            className="px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 disabled:opacity-50"
          >
            测试登录
          </button>
          
          <button
            onClick={testRegister}
            disabled={loading}
            className="px-4 py-2 bg-purple-500 text-white rounded-md hover:bg-purple-600 disabled:opacity-50"
          >
            测试注册
          </button>
        </div>

        {result && (
          <div className="bg-gray-50 p-4 rounded-md">
            <h3 className="font-medium mb-2">测试结果 ({result.type})</h3>
            <div className={`p-3 rounded ${result.success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
              <p><strong>状态:</strong> {result.success ? '成功' : '失败'}</p>
              {result.error && <p><strong>错误:</strong> {result.error}</p>}
              {result.data && (
                <details className="mt-2">
                  <summary className="cursor-pointer font-medium">查看详细数据</summary>
                  <pre className="mt-2 text-xs overflow-auto">
                    {JSON.stringify(result.data, null, 2)}
                  </pre>
                </details>
              )}
            </div>
          </div>
        )}

        <div className="mt-6 text-sm text-gray-600">
          <p><strong>环境变量检查:</strong></p>
          <p>VITE_SUPABASE_URL: {import.meta.env.VITE_SUPABASE_URL ? '✓ 已设置' : '✗ 未设置'}</p>
          <p>VITE_SUPABASE_ANON_KEY: {import.meta.env.VITE_SUPABASE_ANON_KEY ? '✓ 已设置' : '✗ 未设置'}</p>
        </div>
      </div>
    </div>
  )
}

export default TestLogin