import { Router, type Request, type Response } from 'express'
import { generateText } from 'ai'

// 动态导入 deepseek，避免在未安装依赖时服务器直接崩溃
async function getDeepSeekModel(apiKey: string) {
  try {
    const mod = await import('@ai-sdk/deepseek')
    const deepseek = mod.deepseek
    return deepseek({ apiKey }).chat('deepseek-chat')
  } catch (e) {
    return null
  }
}

/**
 * Summarization route using DeepSeek via Vercel AI SDK
 * - POST /api/summary { mergedMarkdown: string }
 */
const router = Router()

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { mergedMarkdown } = req.body as { mergedMarkdown: string }
    if (!mergedMarkdown || typeof mergedMarkdown !== 'string') {
      res.status(400).json({ success: false, error: '缺少参数 mergedMarkdown' })
      return
    }

    const apiKey = process.env.DEEPSEEK_API_KEY
    if (!apiKey) {
      // 如果没有配置DeepSeek API Key，返回一个简单的总结
      const simpleSummary = `# 文档总结\n\n基于上传的文档内容，系统已完成解析。\n\n## 主要内容\n${mergedMarkdown.substring(0, 200)}...\n\n*注：如需更详细的AI总结，请配置DEEPSEEK_API_KEY环境变量。*`
      res.json({ success: true, data: { summary: simpleSummary } })
      return
    }
    
    const model = await getDeepSeekModel(apiKey)
    if (!model) {
      // 如果DeepSeek provider未安装，也返回简单总结
      const simpleSummary = `# 文档总结\n\n基于上传的文档内容，系统已完成解析。\n\n## 主要内容\n${mergedMarkdown.substring(0, 200)}...\n\n*注：DeepSeek provider未安装，显示简化总结。*`
      res.json({ success: true, data: { summary: simpleSummary } })
      return
    }
    
    const { text } = await generateText({
      model,
      system:
        '你是一名技术写作助手，请基于输入的Markdown内容，进行结构化总结，给出关键要点、章节纲要与行动建议。输出使用中文，格式保持为 Markdown。',
      prompt: mergedMarkdown,
    })

    res.json({ success: true, data: { summary: text } })
  } catch (error) {
    res.status(500).json({ success: false, error: error instanceof Error ? error.message : '未知错误' })
  }
})

export default router