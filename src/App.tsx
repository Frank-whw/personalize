import React, { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useAppStore } from './store'
import { supabase } from './lib/supabase'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import Upload from './pages/Upload'
import Personas from './pages/Personas'
import Generate from './pages/Generate'
import Profile from './pages/Profile'
import Login from './pages/Login'
import TestLogin from './pages/TestLogin'
import './index.css'

// 受保护的路由组件
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAppStore()
  const location = useLocation()
  
  if (!user) {
    return <Navigate to="/login" state={{ from: { pathname: location.pathname } }} replace />
  }
  
  return <>{children}</>
}

function App() {
  const { setUser, setLoading } = useAppStore()

  useEffect(() => {
    // 检查用户登录状态
    const checkUser = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        
        if (user) {
          // 获取用户详细信息
          const { data: userData, error } = await supabase
            .from('users')
            .select('*')
            .eq('id', user.id)
            .single()
          
          if (!error && userData) {
            setUser({
              id: user.id,
              email: user.email!,
              name: userData.name || userData.full_name || user.email!.split('@')[0],
              full_name: userData.full_name || '',
              bio: userData.bio || '',
              company: userData.company || '',
              position: userData.position || '',
              plan: userData.plan || 'free',
              usage_count: userData.usage_count || 0,
              created_at: user.created_at!,
              updated_at: userData.updated_at || user.created_at!
            })
          }
        }
      } catch (error) {
        console.error('检查用户状态失败:', error)
      } finally {
        setLoading(false)
      }
    }

    checkUser()

    // 监听认证状态变化
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_OUT' || !session) {
          setUser(null)
        } else if (event === 'SIGNED_IN' && session) {
          // 用户登录时获取详细信息
          const { data: userData, error } = await supabase
            .from('users')
            .select('*')
            .eq('id', session.user.id)
            .single()
          
          if (!error && userData) {
            setUser({
              id: session.user.id,
              email: session.user.email!,
              name: userData.name || userData.full_name || session.user.email!.split('@')[0],
              full_name: userData.full_name || '',
              bio: userData.bio || '',
              company: userData.company || '',
              position: userData.position || '',
              plan: userData.plan || 'free',
              usage_count: userData.usage_count || 0,
              created_at: session.user.created_at!,
              updated_at: userData.updated_at || session.user.created_at!
            })
          }
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [setUser, setLoading])

  return (
    <Router>
      <div className="App min-h-screen bg-gray-50">
        <Navbar />
        <Routes>
          {/* 公开路由 */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/test-login" element={<TestLogin />} />
          
          {/* 受保护的路由 */}
          <Route 
            path="/upload" 
            element={
              <ProtectedRoute>
                <Upload />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/personas" 
            element={
              <ProtectedRoute>
                <Personas />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/generate" 
            element={
              <ProtectedRoute>
                <Generate />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/profile" 
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } 
          />
          
          {/* 404页面 */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  )
}

export default App
