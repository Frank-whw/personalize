import React, { useState, useEffect } from 'react'
import { User, FileText, Users, TrendingUp, Settings, Edit2, Save, X } from 'lucide-react'
import { useAppStore } from '../store'
import { supabase } from '../lib/supabase'

interface UserStats {
  documentsCount: number
  personasCount: number
  contentsCount: number
  totalRating: number
}

interface EditableField {
  field: string
  value: string
  isEditing: boolean
}

const Profile: React.FC = () => {
  const { user, setUser } = useAppStore()
  const [stats, setStats] = useState<UserStats>({
    documentsCount: 0,
    personasCount: 0,
    contentsCount: 0,
    totalRating: 0
  })
  const [editableFields, setEditableFields] = useState<EditableField[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (user) {
      loadUserStats()
      initEditableFields()
    }
  }, [user])

  const initEditableFields = () => {
    if (!user) return
    
    setEditableFields([
      { field: 'full_name', value: user.full_name || '', isEditing: false },
      { field: 'bio', value: user.bio || '', isEditing: false },
      { field: 'company', value: user.company || '', isEditing: false },
      { field: 'position', value: user.position || '', isEditing: false }
    ])
  }

  const loadUserStats = async () => {
    if (!user) return
    
    setIsLoading(true)
    try {
      // 获取文档数量
      const { count: documentsCount } = await supabase
        .from('documents')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)

      // 获取人设数量
      const { count: personasCount } = await supabase
        .from('personas')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)

      // 获取内容数量和平均评分
      const { data: contents } = await supabase
        .from('contents')
        .select('rating')
        .eq('user_id', user.id)

      const contentsCount = contents?.length || 0
      const totalRating = contents?.reduce((sum, content) => {
        return sum + (content.rating || 0)
      }, 0) || 0
      const avgRating = contentsCount > 0 ? totalRating / contentsCount : 0

      setStats({
        documentsCount: documentsCount || 0,
        personasCount: personasCount || 0,
        contentsCount,
        totalRating: Math.round(avgRating * 10) / 10
      })
    } catch (error) {
      console.error('加载用户统计失败:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleEditField = (field: string) => {
    setEditableFields(prev => 
      prev.map(f => 
        f.field === field 
          ? { ...f, isEditing: true }
          : { ...f, isEditing: false }
      )
    )
  }

  const handleFieldChange = (field: string, value: string) => {
    setEditableFields(prev => 
      prev.map(f => 
        f.field === field 
          ? { ...f, value }
          : f
      )
    )
  }

  const handleSaveField = async (field: string) => {
    if (!user) return
    
    const fieldData = editableFields.find(f => f.field === field)
    if (!fieldData) return

    setIsSaving(true)
    try {
      const { data, error } = await supabase
        .from('users')
        .update({ [field]: fieldData.value })
        .eq('id', user.id)
        .select()
        .single()

      if (error) throw error
      
      // 更新本地用户信息
      const updatedUser = {
        ...user,
        [field]: fieldData.value,
        updated_at: new Date().toISOString()
      }
      setUser(updatedUser)
      
      // 退出编辑模式
      setEditableFields(prev => 
        prev.map(f => 
          f.field === field 
            ? { ...f, isEditing: false }
            : f
        )
      )
    } catch (error) {
      console.error('保存用户信息失败:', error)
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancelEdit = (field: string) => {
    if (!user) return
    
    setEditableFields(prev => 
      prev.map(f => 
        f.field === field 
          ? { 
              ...f, 
              isEditing: false, 
              value: (user as any)[field] || '' 
            }
          : f
      )
    )
  }

  const getFieldLabel = (field: string): string => {
    const labels: Record<string, string> = {
      full_name: '姓名',
      bio: '个人简介',
      company: '公司',
      position: '职位'
    }
    return labels[field] || field
  }

  const getFieldPlaceholder = (field: string): string => {
    const placeholders: Record<string, string> = {
      full_name: '请输入您的姓名',
      bio: '请简单介绍一下自己',
      company: '请输入您的公司名称',
      position: '请输入您的职位'
    }
    return placeholders[field] || ''
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">请先登录</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* 页面标题 */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">个人中心</h1>
          <p className="text-gray-600 mt-2">管理您的个人信息和查看使用统计</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* 左侧：个人信息 */}
          <div className="lg:col-span-2 space-y-6">
            {/* 基本信息卡片 */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">基本信息</h2>
                <Settings className="w-5 h-5 text-gray-400" />
              </div>
              
              <div className="space-y-6">
                {/* 头像和邮箱 */}
                <div className="flex items-center space-x-4">
                  <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                    <User className="w-8 h-8 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-lg font-medium text-gray-900">
                      {user.full_name || '未设置姓名'}
                    </p>
                    <p className="text-gray-600">{user.email}</p>
                    <p className="text-sm text-gray-500">
                      注册时间：{new Date(user.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                
                {/* 可编辑字段 */}
                <div className="space-y-4">
                  {editableFields.map((field) => (
                    <div key={field.field} className="border-b border-gray-200 pb-4">
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-sm font-medium text-gray-700">
                          {getFieldLabel(field.field)}
                        </label>
                        {!field.isEditing ? (
                          <button
                            onClick={() => handleEditField(field.field)}
                            className="text-blue-600 hover:text-blue-700 text-sm flex items-center space-x-1"
                          >
                            <Edit2 className="w-4 h-4" />
                            <span>编辑</span>
                          </button>
                        ) : (
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => handleSaveField(field.field)}
                              disabled={isSaving}
                              className="text-green-600 hover:text-green-700 text-sm flex items-center space-x-1 disabled:opacity-50"
                            >
                              <Save className="w-4 h-4" />
                              <span>保存</span>
                            </button>
                            <button
                              onClick={() => handleCancelEdit(field.field)}
                              className="text-gray-600 hover:text-gray-700 text-sm flex items-center space-x-1"
                            >
                              <X className="w-4 h-4" />
                              <span>取消</span>
                            </button>
                          </div>
                        )}
                      </div>
                      
                      {field.isEditing ? (
                        field.field === 'bio' ? (
                          <textarea
                            value={field.value}
                            onChange={(e) => handleFieldChange(field.field, e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            rows={3}
                            placeholder={getFieldPlaceholder(field.field)}
                          />
                        ) : (
                          <input
                            type="text"
                            value={field.value}
                            onChange={(e) => handleFieldChange(field.field, e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            placeholder={getFieldPlaceholder(field.field)}
                          />
                        )
                      ) : (
                        <p className="text-gray-900">
                          {field.value || (
                            <span className="text-gray-400 italic">
                              {getFieldPlaceholder(field.field)}
                            </span>
                          )}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 右侧：使用统计 */}
          <div className="space-y-6">
            {/* 统计卡片 */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">使用统计</h3>
              
              {isLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-4 bg-gray-200 rounded mb-2"></div>
                      <div className="h-8 bg-gray-200 rounded"></div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <FileText className="w-5 h-5 text-blue-600" />
                      <span className="text-sm font-medium text-gray-700">上传文档</span>
                    </div>
                    <span className="text-xl font-bold text-blue-600">
                      {stats.documentsCount}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Users className="w-5 h-5 text-green-600" />
                      <span className="text-sm font-medium text-gray-700">虚拟人设</span>
                    </div>
                    <span className="text-xl font-bold text-green-600">
                      {stats.personasCount}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <TrendingUp className="w-5 h-5 text-purple-600" />
                      <span className="text-sm font-medium text-gray-700">生成内容</span>
                    </div>
                    <span className="text-xl font-bold text-purple-600">
                      {stats.contentsCount}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <span className="text-yellow-600 text-lg">⭐</span>
                      <span className="text-sm font-medium text-gray-700">平均评分</span>
                    </div>
                    <span className="text-xl font-bold text-yellow-600">
                      {stats.totalRating > 0 ? `${stats.totalRating}/5` : '-'}
                    </span>
                  </div>
                </div>
              )}
            </div>
            
            {/* 快捷操作 */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">快捷操作</h3>
              <div className="space-y-3">
                <button 
                  onClick={() => window.location.href = '/upload'}
                  className="w-full text-left px-4 py-3 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <FileText className="w-5 h-5 text-blue-600" />
                    <span className="font-medium text-blue-900">上传新文档</span>
                  </div>
                  <p className="text-sm text-blue-700 mt-1 ml-8">
                    上传PDF文档开始分析
                  </p>
                </button>
                
                <button 
                  onClick={() => window.location.href = '/personas'}
                  className="w-full text-left px-4 py-3 bg-green-50 hover:bg-green-100 rounded-lg transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <Users className="w-5 h-5 text-green-600" />
                    <span className="font-medium text-green-900">管理虚拟人设</span>
                  </div>
                  <p className="text-sm text-green-700 mt-1 ml-8">
                    创建和编辑虚拟人设
                  </p>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Profile