import { Request, Response, Router } from 'express'
import { generateText } from 'ai'

const router = Router()

interface GenerateRequest {
  contentType: string
  requirement: string
  persona: {
    id: string
    name: string
    role_type: string
    personality?: string
    language_style?: string
    document_id?: string
  }
  documentSummary?: string
}

// 动态导入 DeepSeek 模型
async function getDeepSeekModel(apiKey: string) {
  try {
    const { createDeepSeek } = await import('@ai-sdk/deepseek')
    const deepseek = createDeepSeek({
      apiKey: apiKey,
    })
    return deepseek('deepseek-chat')
  } catch (error) {
    console.error('DeepSeek provider not available:', error)
    return null
  }
}

// 生成内容类型的系统提示
function getSystemPrompt(contentType: string, persona: any, documentSummary?: string): string {
  const roleMap = {
    'customer': '专业客户',
    'kol': '知名KOL',
    'expert': '行业专家',
    'influencer': '影响力网红'
  }
  
  const roleDescription = roleMap[persona.role_type as keyof typeof roleMap] || '专业用户'
  
  const basePrompt = `你是一位${roleDescription}，名叫${persona.name}。`
  
  let personalityPrompt = ''
  if (persona.personality) {
    personalityPrompt = `你的性格特点是：${persona.personality}。`
  }
  
  let stylePrompt = ''
  if (persona.language_style) {
    stylePrompt = `你的语言风格是：${persona.language_style}。`
  }
  
  let documentContext = ''
  if (documentSummary) {
    documentContext = `\n\n背景资料：${documentSummary}\n请结合这些背景信息来创作内容。`
  }
  
  const contentTypePrompts = {
    'social_post': `请创作一篇适合社交媒体平台的帖子，内容要生动有趣，能够引起互动。使用合适的emoji和话题标签。`,
    'product_review': `请写一篇详细的产品评测，包含客观的分析和主观的使用感受，要有具体的评分和推荐理由。`,
    'blog_article': `请写一篇深度的博客文章，结构清晰，观点明确，有理有据，适合专业读者阅读。`,
    'marketing_copy': `请创作一份有说服力的营销文案，突出产品优势，包含明确的行动号召，能够促进转化。`
  }
  
  return `${basePrompt}${personalityPrompt}${stylePrompt}

${contentTypePrompts[contentType as keyof typeof contentTypePrompts] || '请创作相关内容。'}

请确保内容：
1. 符合你的角色身份和性格特点
2. 语言风格自然流畅
3. 内容有价值且吸引人
4. 长度适中，结构清晰${documentContext}`
}

// 生成简化内容的函数（降级方案）
function generateSimpleContent(contentType: string, requirement: string, persona: any): string {
  const roleLabel = {
    'customer': '客户',
    'kol': 'KOL', 
    'expert': '专家',
    'influencer': '网红'
  }[persona.role_type] || '用户'
  
  switch (contentType) {
    case 'social_post':
      return `🌟 作为${roleLabel}${persona.name}，我想分享关于"${requirement}"的看法：

${persona.personality ? `以我的性格特点，` : ''}这个话题确实值得关注！希望能给大家带来一些启发。

${persona.language_style || '期待与大家交流讨论！'}

#分享 #${roleLabel}观点`

    case 'product_review':
      return `📝 ${roleLabel}${persona.name}的评测：${requirement}

基于我的专业经验，从以下几个方面来评价：

🔍 **综合分析**
- 产品特色突出
- 用户体验良好  
- 整体表现不错

💭 **个人感受**
${persona.personality || '总体来说比较满意'}，${persona.language_style || '推荐给有需要的朋友'}。

⭐ **评分：4/5**`

    case 'blog_article':
      return `# ${requirement} - ${roleLabel}${persona.name}的思考

## 前言
作为${roleLabel}，我想分享一些关于"${requirement}"的深度思考。

## 核心观点
${persona.personality ? `结合我的特点，` : ''}我认为这个话题有以下几个关键点值得关注：

1. **现状分析** - 当前的发展趋势
2. **深入思考** - 背后的逻辑和原因  
3. **未来展望** - 可能的发展方向

## 总结
${persona.language_style || '希望这些思考对大家有所帮助。'}

---
*${persona.name} 原创内容*`

    case 'marketing_copy':
      return `🎯 ${requirement} - ${roleLabel}${persona.name}推荐！

✨ **为什么值得选择？**
作为${roleLabel}，我见过很多产品，这个确实不错：

🔥 **核心优势**
- 品质可靠
- 体验优秀
- 性价比高

💎 **特别推荐**
${persona.personality || '基于我的专业判断'}，${persona.language_style || '强烈推荐给大家！'}

👆 了解更多详情

#推荐 #${roleLabel}选择`

    default:
      return `关于"${requirement}"，作为${roleLabel}${persona.name}，我认为这是一个很有意思的话题。${persona.personality || ''}${persona.language_style || '希望能与大家多多交流！'}`
  }
}

const generateContentHandler = async (req: Request, res: Response) => {
  try {
    const { contentType, requirement, persona, documentSummary }: GenerateRequest = req.body

    if (!contentType || !requirement || !persona) {
      return res.status(400).json({ 
        error: '缺少必要参数：contentType, requirement, persona' 
      })
    }

    // 检查 DeepSeek API Key
    const apiKey = process.env.DEEPSEEK_API_KEY
    if (!apiKey) {
      console.log('DeepSeek API key not configured, using simple content generation')
      const simpleContent = generateSimpleContent(contentType, requirement, persona)
      return res.json({ 
        content: simpleContent,
        source: 'simple_generation'
      })
    }

    try {
      // 尝试使用 DeepSeek AI 生成内容
      const model = await getDeepSeekModel(apiKey)
      if (!model) {
        throw new Error('DeepSeek model not available')
      }

      const systemPrompt = getSystemPrompt(contentType, persona, documentSummary)
      
      const { text } = await generateText({
        model,
        system: systemPrompt,
        prompt: `请根据以下要求创作内容：${requirement}`,
        maxTokens: 1000,
        temperature: 0.7,
      })

      return res.json({ 
        content: text,
        source: 'deepseek_ai'
      })

    } catch (aiError) {
      console.error('AI generation failed, falling back to simple generation:', aiError)
      
      // 降级到简单内容生成
      const simpleContent = generateSimpleContent(contentType, requirement, persona)
      return res.json({ 
        content: simpleContent,
        source: 'simple_generation_fallback'
      })
    }

  } catch (error) {
    console.error('Content generation error:', error)
    res.status(500).json({ 
      error: '内容生成失败，请稍后重试',
      details: error instanceof Error ? error.message : '未知错误'
    })
  }
}

// POST /api/generate/content
router.post('/content', generateContentHandler)

export default router