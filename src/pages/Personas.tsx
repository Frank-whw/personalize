import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Users, Plus, Edit, Trash2, User, Sparkles, MessageSquare } from 'lucide-react'
import { useAppStore } from '../store'
import { supabase, Persona } from '../lib/supabase'

interface PersonaCardProps {
  persona: Persona
  onEdit: (persona: Persona) => void
  onDelete: (id: string) => void
  onGenerate: (persona: Persona) => void
}

const PersonaCard: React.FC<PersonaCardProps> = ({ persona, onEdit, onDelete, onGenerate }) => {
  const getRoleColor = (role: string) => {
    switch (role) {
      case 'customer': return 'bg-green-100 text-green-800'
      case 'kol': return 'bg-purple-100 text-purple-800'
      case 'expert': return 'bg-blue-100 text-blue-800'
      case 'influencer': return 'bg-pink-100 text-pink-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'customer': return '客户'
      case 'kol': return 'KOL'
      case 'expert': return '专家'
      case 'influencer': return '网红'
      default: return '未知'
    }
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
            <User className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{persona.name}</h3>
            <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${getRoleColor(persona.role_type)}`}>
              {getRoleLabel(persona.role_type)}
            </span>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => onEdit(persona)}
            className="text-gray-400 hover:text-blue-600 transition-colors"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            onClick={() => onDelete(persona.id)}
            className="text-gray-400 hover:text-red-600 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
      
      <div className="space-y-3 mb-4">
        {persona.personality && (
          <div>
            <p className="text-sm font-medium text-gray-700 mb-1">性格特点</p>
            <p className="text-sm text-gray-600">{persona.personality}</p>
          </div>
        )}
        {persona.language_style && (
          <div>
            <p className="text-sm font-medium text-gray-700 mb-1">语言风格</p>
            <p className="text-sm text-gray-600">{persona.language_style}</p>
          </div>
        )}
      </div>
      
      <button
        onClick={() => onGenerate(persona)}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg text-sm font-medium transition-colors flex items-center justify-center space-x-2"
      >
        <MessageSquare className="w-4 h-4" />
        <span>生成内容</span>
      </button>
    </div>
  )
}

interface PersonaFormProps {
  persona?: Persona
  documentId: string
  onSave: (persona: Partial<Persona>) => void
  onCancel: () => void
}

const PersonaForm: React.FC<PersonaFormProps> = ({ persona, documentId, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    name: persona?.name || '',
    role_type: persona?.role_type || 'customer',
    personality: persona?.personality || '',
    language_style: persona?.language_style || ''
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave({
      ...formData,
      document_id: documentId
    })
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          {persona ? '编辑虚拟人设' : '创建虚拟人设'}
        </h3>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              人设名称
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="输入人设名称"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              角色类型
            </label>
            <select
              value={formData.role_type}
              onChange={(e) => setFormData({ ...formData, role_type: e.target.value as any })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="customer">客户</option>
              <option value="kol">KOL</option>
              <option value="expert">专家</option>
              <option value="influencer">网红</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              性格特点
            </label>
            <textarea
              value={formData.personality}
              onChange={(e) => setFormData({ ...formData, personality: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={3}
              placeholder="描述人设的性格特点"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              语言风格
            </label>
            <textarea
              value={formData.language_style}
              onChange={(e) => setFormData({ ...formData, language_style: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={3}
              placeholder="描述人设的语言风格"
            />
          </div>
          
          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              保存
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const Personas: React.FC = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { personas, setPersonas, addPersona, updatePersona, setCurrentPersona } = useAppStore()
  const [showForm, setShowForm] = useState(false)
  const [editingPersona, setEditingPersona] = useState<Persona | undefined>()
  const [documentId, setDocumentId] = useState<string>('')
  const [isGenerating, setIsGenerating] = useState(false)

  useEffect(() => {
    // 从路由状态获取文档ID
    const docId = location.state?.documentId
    if (docId) {
      setDocumentId(docId)
      loadPersonas(docId)
    } else {
      // 如果没有documentId，显示提示信息
      console.warn('未找到文档ID，请先上传文档')
    }
  }, [location.state])

  const loadPersonas = async (docId: string) => {
    try {
      const { data, error } = await supabase
        .from('personas')
        .select('*')
        .eq('document_id', docId)
        .order('created_at', { ascending: false })

      if (error) throw error
      setPersonas(data || [])
    } catch (error) {
      console.error('加载虚拟人设失败:', error)
    }
  }

  const generateDefaultPersonas = async () => {
    setIsGenerating(true)
    try {
      // 生成默认的虚拟人设
      const defaultPersonas = [
        {
          name: '专业客户',
          role_type: 'customer' as const,
          personality: '理性、注重细节、追求性价比，喜欢深入了解产品功能和优势',
          language_style: '正式、专业、逻辑清晰，喜欢用数据和事实说话'
        },
        {
          name: '时尚KOL',
          role_type: 'kol' as const,
          personality: '时尚敏感、影响力强、善于发现趋势，注重个人品牌形象',
          language_style: '活泼、有感染力、善用流行词汇，擅长营造氛围'
        },
        {
          name: '行业专家',
          role_type: 'expert' as const,
          personality: '权威、严谨、经验丰富，注重专业性和可信度',
          language_style: '专业、权威、条理清晰，善用专业术语和案例分析'
        }
      ]

      for (const personaData of defaultPersonas) {
        const { data, error } = await supabase
          .from('personas')
          .insert({
            ...personaData,
            document_id: documentId
          })
          .select()
          .single()

        if (error) throw error
        addPersona(data)
      }
    } catch (error) {
      console.error('生成默认虚拟人设失败:', error)
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSavePersona = async (personaData: Partial<Persona>) => {
    try {
      if (editingPersona) {
        // 更新现有人设
        const { data, error } = await supabase
          .from('personas')
          .update(personaData)
          .eq('id', editingPersona.id)
          .select()
          .single()

        if (error) throw error
        updatePersona(editingPersona.id, data)
      } else {
        // 创建新人设
        const { data, error } = await supabase
          .from('personas')
          .insert(personaData)
          .select()
          .single()

        if (error) throw error
        addPersona(data)
      }
      
      setShowForm(false)
      setEditingPersona(undefined)
    } catch (error) {
      console.error('保存虚拟人设失败:', error)
    }
  }

  const handleDeletePersona = async (id: string) => {
    if (!confirm('确定要删除这个虚拟人设吗？')) return
    
    try {
      const { error } = await supabase
        .from('personas')
        .delete()
        .eq('id', id)

      if (error) throw error
      setPersonas(personas.filter(p => p.id !== id))
    } catch (error) {
      console.error('删除虚拟人设失败:', error)
    }
  }

  const handleGenerateContent = (persona: Persona) => {
    setCurrentPersona(persona)
    navigate('/generate', { state: { persona } })
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* 页面标题 */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              虚拟人设管理
            </h1>
            <p className="text-lg text-gray-600">
              基于文档内容生成的虚拟人设，用于创作个性化内容
            </p>
          </div>
          <div className="flex space-x-3">
            {personas.length === 0 && (
              <button
                onClick={generateDefaultPersonas}
                disabled={isGenerating}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center space-x-2 disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isGenerating ? '生成中...' : 'AI生成人设'}</span>
              </button>
            )}
            <button
              onClick={() => setShowForm(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center space-x-2"
            >
              <Plus className="w-4 h-4" />
              <span>创建人设</span>
            </button>
          </div>
        </div>

        {/* 虚拟人设列表 */}
        {personas.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {personas.map((persona) => (
              <PersonaCard
                key={persona.id}
                persona={persona}
                onEdit={(persona) => {
                  setEditingPersona(persona)
                  setShowForm(true)
                }}
                onDelete={handleDeletePersona}
                onGenerate={handleGenerateContent}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              还没有虚拟人设
            </h3>
            <p className="text-gray-600 mb-6">
              点击"AI生成人设"让AI为您创建默认人设，或手动创建自定义人设
            </p>
          </div>
        )}

        {/* 人设表单弹窗 */}
        {showForm && (
          <PersonaForm
            persona={editingPersona}
            documentId={documentId}
            onSave={handleSavePersona}
            onCancel={() => {
              setShowForm(false)
              setEditingPersona(undefined)
            }}
          />
        )}
      </div>
    </div>
  )
}

export default Personas