'use client'

import { useState, useEffect } from 'react'
import { generatePersonalizedContentAction } from '../actions/generate'
import { getUserDocumentsAction } from '../actions/parse'
import { generateSummaryAction } from '../actions/summary'

interface Persona {
  id: string
  name: string
  role_type: string
  personality?: string
  language_style?: string
  document_id?: string
}

interface Document {
  id: string
  filename: string
  status: string
}

interface GenerateContentResult {
  success: boolean
  content?: string
  source?: string
  error?: string
}

const CONTENT_TYPES = [
  { value: 'social_post', label: '社交媒体帖子', description: '适合微博、朋友圈等平台的内容' },
  { value: 'product_review', label: '产品评测', description: '详细的产品分析和评价' },
  { value: 'blog_article', label: '博客文章', description: '深度的专业文章' },
  { value: 'marketing_copy', label: '营销文案', description: '有说服力的推广内容' }
]

const ROLE_TYPES = [
  { value: 'customer', label: '专业客户' },
  { value: 'kol', label: '知名KOL' },
  { value: 'expert', label: '行业专家' },
  { value: 'influencer', label: '影响力网红' }
]

export default function GeneratePage() {
  const [contentType, setContentType] = useState('social_post')
  const [requirement, setRequirement] = useState('')
  const [persona, setPersona] = useState<Persona>({
    id: '1',
    name: '',
    role_type: 'customer',
    personality: '',
    language_style: ''
  })
  const [documents, setDocuments] = useState<Document[]>([])
  const [selectedDocument, setSelectedDocument] = useState('')
  const [documentSummary, setDocumentSummary] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<GenerateContentResult | null>(null)

  // 加载用户文档
  useEffect(() => {
    loadDocuments()
  }, [])

  const loadDocuments = async () => {
    try {
      const result = await getUserDocumentsAction()
      if (result.success && result.documents) {
        setDocuments(result.documents.filter(doc => doc.status === 'completed'))
      }
    } catch (error) {
      console.error('加载文档失败:', error)
    }
  }

  // 生成文档总结作为背景资料
  const generateDocumentSummary = async (documentId: string) => {
    if (!documentId) {
      setDocumentSummary('')
      return
    }

    try {
      const document = documents.find(doc => doc.id === documentId)
      if (!document) return

      // 这里应该获取文档的实际内容，暂时使用文档信息作为示例
      const content = `文档名称: ${document.filename}\n状态: ${document.status}`
      
      const summaryResult = await generateSummaryAction(content)
      if (summaryResult.success && summaryResult.summary) {
        setDocumentSummary(summaryResult.summary)
      }
    } catch (error) {
      console.error('生成文档总结失败:', error)
    }
  }

  // 处理文档选择变化
  const handleDocumentChange = (documentId: string) => {
    setSelectedDocument(documentId)
    generateDocumentSummary(documentId)
  }

  // 生成个性化内容
  const generateContent = async () => {
    if (!requirement.trim() || !persona.name.trim()) {
      alert('请填写内容要求和角色名称')
      return
    }

    setLoading(true)
    setResult(null)

    try {
      const request = {
        contentType,
        requirement: requirement.trim(),
        persona: {
          ...persona,
          document_id: selectedDocument || undefined
        },
        documentSummary: documentSummary || undefined
      }

      const generateResult = await generatePersonalizedContentAction(request)
      setResult(generateResult)
    } catch (error) {
      console.error('生成内容失败:', error)
      setResult({
        success: false,
        error: '生成内容失败，请稍后重试'
      })
    } finally {
      setLoading(false)
    }
  }

  // 复制内容到剪贴板
  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      alert('内容已复制到剪贴板')
    } catch (error) {
      console.error('复制失败:', error)
      alert('复制失败，请手动复制')
    }
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">个性化内容生成</h1>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* 左侧：配置区域 */}
          <div className="space-y-6">
            {/* 内容类型选择 */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">内容类型</h2>
              <div className="space-y-3">
                {CONTENT_TYPES.map(type => (
                  <label key={type.value} className="flex items-start space-x-3 cursor-pointer">
                    <input
                      type="radio"
                      name="contentType"
                      value={type.value}
                      checked={contentType === type.value}
                      onChange={(e) => setContentType(e.target.value)}
                      className="mt-1 w-4 h-4 text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                      <div className="font-medium text-gray-900">{type.label}</div>
                      <div className="text-sm text-gray-500">{type.description}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* 角色设定 */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">角色设定</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    角色名称 *
                  </label>
                  <input
                    type="text"
                    value={persona.name}
                    onChange={(e) => setPersona(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="例如：张小明"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    角色类型
                  </label>
                  <select
                    value={persona.role_type}
                    onChange={(e) => setPersona(prev => ({ ...prev, role_type: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {ROLE_TYPES.map(role => (
                      <option key={role.value} value={role.value}>
                        {role.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    性格特点
                  </label>
                  <input
                    type="text"
                    value={persona.personality || ''}
                    onChange={(e) => setPersona(prev => ({ ...prev, personality: e.target.value }))}
                    placeholder="例如：幽默风趣、严谨专业"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    语言风格
                  </label>
                  <input
                    type="text"
                    value={persona.language_style || ''}
                    onChange={(e) => setPersona(prev => ({ ...prev, language_style: e.target.value }))}
                    placeholder="例如：简洁明了、生动活泼"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {/* 背景文档 */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">背景文档（可选）</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    选择文档
                  </label>
                  <select
                    value={selectedDocument}
                    onChange={(e) => handleDocumentChange(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">不使用背景文档</option>
                    {documents.map(doc => (
                      <option key={doc.id} value={doc.id}>
                        {doc.filename}
                      </option>
                    ))}
                  </select>
                </div>

                {documentSummary && (
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm font-medium text-gray-700 mb-2">文档总结：</p>
                    <p className="text-sm text-gray-600">{documentSummary}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 右侧：内容生成区域 */}
          <div className="space-y-6">
            {/* 内容要求 */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">内容要求</h2>
              <textarea
                value={requirement}
                onChange={(e) => setRequirement(e.target.value)}
                placeholder="请描述您希望生成的内容要求，例如：写一篇关于新款手机的评测，重点介绍摄影功能..."
                rows={6}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              />
              
              <button
                onClick={generateContent}
                disabled={loading}
                className="mt-4 w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
              >
                {loading ? '生成中...' : '生成内容'}
              </button>
            </div>

            {/* 生成结果 */}
            {result && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold text-gray-800">生成结果</h2>
                  {result.success && result.content && (
                    <button
                      onClick={() => copyToClipboard(result.content!)}
                      className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                    >
                      复制
                    </button>
                  )}
                </div>

                {result.success ? (
                  <div>
                    <div className="mb-2">
                      <span className="text-xs text-gray-500">
                        来源: {result.source === 'deepseek_ai' ? 'AI生成' : '模板生成'}
                      </span>
                    </div>
                    <div className="prose prose-sm max-w-none">
                      <div className="whitespace-pre-wrap text-gray-700 p-4 bg-gray-50 rounded-lg">
                        {result.content}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-red-600">
                    <p className="font-medium">生成失败</p>
                    <p className="text-sm mt-1">{result.error}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}