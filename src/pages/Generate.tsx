import React, { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Sparkles, Copy, ThumbsUp, ThumbsDown, RefreshCw, User, FileText } from 'lucide-react'
import { useAppStore } from '../store'
import { supabase, Persona, Content } from '../lib/supabase'

interface ContentTypeOption {
  id: string
  label: string
  description: string
  placeholder: string
}

const contentTypes: ContentTypeOption[] = [
  {
    id: 'social_post',
    label: '社交媒体帖子',
    description: '适合微博、朋友圈等社交平台的短文案',
    placeholder: '请描述您想要的帖子内容，如：介绍新产品的优势和特点'
  },
  {
    id: 'product_review',
    label: '产品评测',
    description: '详细的产品使用体验和评价',
    placeholder: '请描述需要评测的产品和重点关注的方面'
  },
  {
    id: 'blog_article',
    label: '博客文章',
    description: '深度的行业分析或知识分享文章',
    placeholder: '请描述文章主题和想要表达的核心观点'
  },
  {
    id: 'marketing_copy',
    label: '营销文案',
    description: '具有说服力的营销推广文案',
    placeholder: '请描述产品/服务和目标受众，以及营销目标'
  }
]

interface GeneratedContentProps {
  content: Content
  onRate: (id: string, rating: number) => void
  onRegenerate: () => void
}

const GeneratedContent: React.FC<GeneratedContentProps> = ({ content, onRate, onRegenerate }) => {
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState<string | null>(null)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content.generated_content)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      if (import.meta.env.DEV) console.error('复制失败:', error)
      setCopyError('复制失败，请手动复制')
      setTimeout(() => setCopyError(null), 3000)
    }
  }

  const handleRate = (rating: number) => {
    onRate(content.id, rating)
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <FileText className="w-5 h-5 text-blue-600" />
          <span className="font-medium text-gray-900">生成的内容</span>
          {content.rating && (
            <span className="text-sm text-gray-500">评分: {content.rating}/5</span>
          )}
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={handleCopy}
            className="text-gray-400 hover:text-blue-600 transition-colors"
            title="复制内容"
          >
            <Copy className="w-4 h-4" />
          </button>
          <button
            onClick={onRegenerate}
            className="text-gray-400 hover:text-green-600 transition-colors"
            title="重新生成"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>
      
      <div className="prose max-w-none mb-4">
        <div className="bg-gray-50 rounded-lg p-4 whitespace-pre-wrap">
          {content.generated_content}
        </div>
      </div>
      
      {copied && (
        <div className="text-sm text-green-600 mb-4">
          ✓ 内容已复制到剪贴板
        </div>
      )}
      {copyError && (
        <div className="text-sm text-red-600 mb-4">
          {copyError}
        </div>
      )}
      
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <span className="text-sm text-gray-600">内容质量评分:</span>
          <div className="flex space-x-1">
            {[1, 2, 3, 4, 5].map((rating) => (
              <button
                key={rating}
                onClick={() => handleRate(rating)}
                className={`w-6 h-6 rounded-full text-xs font-medium transition-colors ${
                  content.rating && content.rating >= rating
                    ? 'bg-yellow-400 text-white'
                    : 'bg-gray-200 text-gray-600 hover:bg-yellow-200'
                }`}
              >
                {rating}
              </button>
            ))}
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <button
            onClick={() => handleRate(content.rating === 5 ? 0 : 5)}
            className={`flex items-center space-x-1 px-3 py-1 rounded-lg text-sm transition-colors ${
              content.rating === 5
                ? 'bg-green-100 text-green-700'
                : 'text-gray-600 hover:bg-green-50 hover:text-green-700'
            }`}
          >
            <ThumbsUp className="w-4 h-4" />
            <span>满意</span>
          </button>
          <button
            onClick={() => handleRate(content.rating === 1 ? 0 : 1)}
            className={`flex items-center space-x-1 px-3 py-1 rounded-lg text-sm transition-colors ${
              content.rating === 1
                ? 'bg-red-100 text-red-700'
                : 'text-gray-600 hover:bg-red-50 hover:text-red-700'
            }`}
          >
            <ThumbsDown className="w-4 h-4" />
            <span>不满意</span>
          </button>
        </div>
      </div>
    </div>
  )
}

const Generate: React.FC = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { contents, addContent, currentPersona } = useAppStore()
  const [persona, setPersona] = useState<Persona | null>(null)
  const [selectedContentType, setSelectedContentType] = useState(contentTypes[0].id)
  const [requirement, setRequirement] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedContents, setGeneratedContents] = useState<Content[]>([])
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    if (!errorMsg) return
    const t = setTimeout(() => setErrorMsg(null), 4000)
    return () => clearTimeout(t)
  }, [errorMsg])

  useEffect(() => {
    // 从路由状态或store获取人设信息
    const personaFromState = location.state?.persona || currentPersona
    if (personaFromState) {
      setPersona(personaFromState)
      loadContents(personaFromState.id)
    } else {
      // 如果没有人设信息，跳转回人设管理页面
      navigate('/personas')
    }
  }, [location.state, currentPersona, navigate])

  const loadContents = async (personaId: string) => {
    try {
      const { data, error } = await supabase
        .from('contents')
        .select('*')
        .eq('persona_id', personaId)
        .order('created_at', { ascending: false })

      if (error) throw error
      setGeneratedContents(data || [])
    } catch (error) {
      if (import.meta.env.DEV) console.error('加载内容失败:', error)
      setErrorMsg('加载内容失败，请稍后重试')
    }
  }

  const generateContent = async () => {
    if (!persona || !requirement.trim()) return

    setIsGenerating(true)
    try {
      // 获取文档摘要（如果存在）
      let documentSummary = ''
      if (persona.document_id) {
        const { data: summaryData } = await supabase
          .from('pages')
          .select('summary')
          .eq('document_id', persona.document_id)
          .eq('page_number', 0)
          .single()
        
        if (summaryData?.summary) {
          documentSummary = summaryData.summary
        }
      }

      // 调用AI内容生成API
      const response = await fetch('/api/generate/content', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contentType: selectedContentType,
          requirement,
          persona: {
            id: persona.id,
            name: persona.name,
            role_type: persona.role_type,
            personality: persona.personality,
            language_style: persona.language_style,
            document_id: persona.document_id
          },
          documentSummary
        })
      })

      if (!response.ok) {
        throw new Error(`AI生成失败: ${response.status}`)
      }

      const result = await response.json()
      const generatedContent = result.content

      // 保存到数据库
      const { data, error } = await supabase
        .from('contents')
        .insert({
          persona_id: persona.id,
          content_type: selectedContentType,
          requirement,
          generated_content: generatedContent
        })
        .select()
        .single()

      if (error) throw error
      
      setGeneratedContents(prev => [data, ...prev])
      addContent(data)
      setRequirement('')
    } catch (error) {
      if (import.meta.env.DEV) console.error('生成内容失败:', error)
      setErrorMsg('生成内容失败，请稍后重试')
    } finally {
      setIsGenerating(false)
    }
  }

  const generateMockContent = (contentType: string, req: string, p: Persona): string => {
    const contentTypeObj = contentTypes.find(ct => ct.id === contentType)
    const roleLabel = {
      'customer': '客户',
      'kol': 'KOL',
      'expert': '专家',
      'influencer': '网红'
    }[p.role_type] || '用户'

    switch (contentType) {
      case 'social_post':
        return `🌟 作为一名${roleLabel}，我想分享一下关于"${req}"的看法：

${p.personality ? `以我${p.personality.slice(0, 20)}的性格来说，` : ''}这个话题真的很有意思！

💡 我的观点：
- 从专业角度来看，这确实值得关注
- 结合我的经验，我认为这会带来积极的影响
- 建议大家可以从多个角度来思考这个问题

${p.language_style ? `${p.language_style.slice(0, 30)}` : '希望我的分享对大家有帮助！'}

#分享 #观点 #${roleLabel}视角`

      case 'product_review':
        return `📝 ${roleLabel}深度评测：${req}

作为${roleLabel}，我从以下几个维度来评测：

🔍 **产品特点分析**
${p.personality ? `基于我${p.personality.slice(0, 30)}的特点，` : ''}我特别关注以下方面：
- 功能实用性：★★★★☆
- 用户体验：★★★★★
- 性价比：★★★★☆

💭 **使用感受**
整体来说，这款产品确实符合我的期待。${p.language_style ? p.language_style.slice(0, 40) : '推荐给有类似需求的朋友们。'}

⭐ **综合评分：4.2/5**

#产品评测 #${roleLabel}推荐 #真实体验`

      case 'blog_article':
        return `# ${req} - ${roleLabel}的深度思考

## 引言

作为一名${roleLabel}，我一直在关注这个领域的发展。${p.personality ? `凭借我${p.personality.slice(0, 30)}的特质，` : ''}今天想和大家分享一些深度思考。

## 核心观点

### 1. 现状分析
从当前的市场环境来看，我们正面临着前所未有的机遇和挑战。

### 2. 深层思考
${p.language_style ? p.language_style.slice(0, 50) : '通过专业的角度分析，'}我认为关键在于如何平衡各方面的因素。

### 3. 未来展望
基于我的经验和观察，未来的发展趋势将会更加多元化。

## 结语

希望这篇文章能够为大家提供一些有价值的思考角度。欢迎在评论区分享你们的观点！

---
*本文由${p.name}原创，转载请注明出处*`

      case 'marketing_copy':
        return `🎯 ${req} - ${roleLabel}强烈推荐！

✨ **为什么选择我们？**

作为${roleLabel}，我见过太多产品，但这个真的不一样：

🔥 **核心优势**
${p.personality ? `• ${p.personality.slice(0, 40)}` : '• 专业品质保证'}
• 用户体验极佳
• 性价比超高


🎁 **特别提醒**
${p.language_style ? p.language_style.slice(0, 50) : '机会难得，建议尽快行动！'}

👆 点击链接，立即了解详情！

#限时优惠 #${roleLabel}推荐 #品质保证`

      default:
        return `基于${roleLabel}的视角，关于"${req}"的内容：\n\n${p.personality || '专业的分析和建议'}\n\n${p.language_style || '希望对您有所帮助！'}`
    }
  }

  const handleRateContent = async (contentId: string, rating: number) => {
    try {
      const { error } = await supabase
        .from('contents')
        .update({ rating })
        .eq('id', contentId)

      if (error) throw error
      
      setGeneratedContents(prev => 
        prev.map(content => 
          content.id === contentId 
            ? { ...content, rating }
            : content
        )
      )
    } catch (error) {
      if (import.meta.env.DEV) console.error('评分失败:', error)
      setErrorMsg('评分失败，请稍后重试')
    }
  }

  const handleRegenerateContent = async (content: Content) => {
    setRequirement(content.requirement)
    setSelectedContentType(content.content_type)
    await generateContent()
  }

  if (!persona) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">加载中...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* 页面标题和人设信息 */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
          <div className="flex items-center space-x-4 mb-4">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
              <User className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {persona.name} - 内容生成
              </h1>
              <p className="text-gray-600">
                角色类型：{{
                  'customer': '客户',
                  'kol': 'KOL', 
                  'expert': '专家',
                  'influencer': '网红'
                }[persona.role_type]} | 基于AI的个性化内容创作
              </p>
            </div>
          </div>
          
          {(persona.personality || persona.language_style) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-4 border-t border-gray-200">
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
          )}
        </div>

        {errorMsg && (
          <div className="rounded-lg bg-red-50 border border-red-200 p-3 mb-8 text-sm text-red-700">
            {errorMsg}
          </div>
        )}

        {/* 内容生成表单 */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            创建新内容
          </h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                内容类型
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {contentTypes.map((type) => (
                  <label key={type.id} className="cursor-pointer">
                    <input
                      type="radio"
                      name="contentType"
                      value={type.id}
                      checked={selectedContentType === type.id}
                      onChange={(e) => setSelectedContentType(e.target.value)}
                      className="sr-only"
                    />
                    <div className={`p-3 rounded-lg border-2 transition-colors ${
                      selectedContentType === type.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}>
                      <p className="font-medium text-gray-900">{type.label}</p>
                      <p className="text-sm text-gray-600">{type.description}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                内容需求描述
              </label>
              <textarea
                value={requirement}
                onChange={(e) => setRequirement(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows={4}
                placeholder={contentTypes.find(ct => ct.id === selectedContentType)?.placeholder}
              />
            </div>
            
            <button
              onClick={generateContent}
              disabled={isGenerating || !requirement.trim()}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-4 rounded-lg font-medium transition-colors flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Sparkles className="w-5 h-5" />
              <span>{isGenerating ? 'AI生成中...' : 'AI生成内容'}</span>
            </button>
          </div>
        </div>

        {/* 生成的内容列表 */}
        {generatedContents.length > 0 && (
          <div className="space-y-6">
            <h2 className="text-lg font-semibold text-gray-900">
              历史生成内容 ({generatedContents.length})
            </h2>
            {generatedContents.map((content) => (
              <GeneratedContent
                key={content.id}
                content={content}
                onRate={handleRateContent}
                onRegenerate={() => handleRegenerateContent(content)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default Generate