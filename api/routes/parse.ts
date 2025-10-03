import { Router, type Request, type Response } from 'express'

/**
 * Custom AI image parsing routes
 * - POST /api/parse/image { imageUrl, pageNumber }
 * - POST /api/parse/images { imageUrls: string[], concurrency?: number }
 */
const router = Router()

interface ImageAnalysisResult {
  pageNumber: number
  imageUrl: string
  content: string
  processedAt: string
}

async function analyzeImage(imageUrl: string, pageNumber: number): Promise<ImageAnalysisResult> {
  // 在函数内部获取环境变量，确保在运行时获取最新值
  const CUSTOM_AI_API_URL = process.env.CUSTOM_AI_API_URL
  const CUSTOM_AI_MODEL = process.env.CUSTOM_AI_MODEL
  const apiKey = process.env.CUSTOM_AI_API_KEY
  
  console.log('Runtime CUSTOM_AI_API_URL:', CUSTOM_AI_API_URL)
  console.log('Runtime CUSTOM_AI_MODEL:', CUSTOM_AI_MODEL)
  // 触发nodemon重启
  console.log('Triggering restart...')
  if (!apiKey) {
    throw new Error('缺少环境变量 CUSTOM_AI_API_KEY')
  }

  // optional: check reachability
  try {
    const headResp = await fetch(imageUrl, { method: 'HEAD' })
    if (!headResp.ok) {
      console.warn(`图片不可直接访问: ${imageUrl} status=${headResp.status}`)
    }
  } catch {
    console.warn('图片可达性检查失败，将直接提交至自定义AI服务解析')
  }

  const prompt = '请解析这张页面截图中的文本内容，保持原有层级结构，以 Markdown 组织，保留标题、列表、表格与重要强调。若有公式或代码段也请用合适的 Markdown 语法表示。不要加入额外说明。'

  const payload = {
    model: CUSTOM_AI_MODEL,
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image_url',
            image_url: {
              url: imageUrl,
            },
          },
          {
            type: 'text',
            text: prompt,
          },
        ],
      },
    ],
  }

  const resp = await fetch(CUSTOM_AI_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
  })

  if (!resp.ok) {
    let errorMessage = `自定义AI服务请求失败: ${resp.status} ${resp.statusText}`
    try {
      const errorData = await resp.json()
      console.error('AI服务错误详情:', errorData)
      
      // 提供更友好的错误信息
      if (errorData?.error?.message) {
        if (errorData.error.message.includes('API key')) {
          errorMessage += ' - API密钥无效或已过期'
        } else if (errorData.error.message.includes('model')) {
          errorMessage += ' - 模型不可用或不支持'
        } else {
          errorMessage += ` - ${errorData.error.message}`
        }
      }
    } catch {
      const errText = await resp.text().catch(() => '')
      if (errText) {
        errorMessage += ` - ${errText}`
      }
    }
    throw new Error(errorMessage)
  }

  const data: any = await resp.json()
  const content = data?.choices?.[0]?.message?.content
  let text = ''
  if (Array.isArray(content)) {
    text = content
      .filter((c: any) => c?.type === 'text' && typeof c?.text === 'string')
      .map((c: any) => c.text)
      .join('\n')
      .trim()
  } else if (typeof content === 'string') {
    text = content.trim()
  }

  if (!text) {
    text = '[分析失败] 自定义AI服务返回内容为空或无法解析'
  }

  return {
    pageNumber,
    imageUrl,
    content: text,
    processedAt: new Date().toISOString(),
  }
}

router.post('/image', async (req: Request, res: Response): Promise<void> => {
  try {
    const { imageUrl, pageNumber } = req.body as { imageUrl: string; pageNumber: number }
    if (!imageUrl || typeof pageNumber !== 'number') {
      res.status(400).json({ success: false, error: '缺少参数 imageUrl 或 pageNumber' })
      return
    }
    const result = await analyzeImage(imageUrl, pageNumber)
    res.json({ success: true, data: result })
  } catch (error) {
    res.status(500).json({ success: false, error: error instanceof Error ? error.message : '未知错误' })
  }
})

router.post('/images', async (req: Request, res: Response): Promise<void> => {
  try {
    const { imageUrls, concurrency = 3 } = req.body as { imageUrls: string[]; concurrency?: number }
    if (!Array.isArray(imageUrls) || imageUrls.length === 0) {
      res.status(400).json({ success: false, error: '参数 imageUrls 不能为空数组' })
      return
    }
    const results: ImageAnalysisResult[] = []
    for (let i = 0; i < imageUrls.length; i += concurrency) {
      const batch = imageUrls.slice(i, i + concurrency)
      const batchPromises = batch.map((url, idx) => analyzeImage(url, i + idx + 1))
      const batchResults = await Promise.allSettled(batchPromises)
      for (const r of batchResults) {
        if (r.status === 'fulfilled') results.push(r.value)
        else {
          results.push({
            pageNumber: results.length + 1,
            imageUrl: 'unknown',
            content: `[分析失败] ${r.reason instanceof Error ? r.reason.message : '未知错误'}`,
            processedAt: new Date().toISOString(),
          })
        }
      }
    }
    res.json({ success: true, data: results })
  } catch (error) {
    res.status(500).json({ success: false, error: error instanceof Error ? error.message : '未知错误' })
  }
})

router.post('/merge', async (req: Request, res: Response): Promise<void> => {
  try {
    const { summaries } = req.body as { summaries: Array<{ pageNumber: number; content: string }> }
    if (!Array.isArray(summaries)) {
      res.status(400).json({ success: false, error: '参数 summaries 必须是数组' })
      return
    }
    const sorted = [...summaries].sort((a, b) => a.pageNumber - b.pageNumber)
    const sections = sorted
      .filter((s) => s.content && !s.content.startsWith('[分析失败]'))
      .map((s) => `【第${s.pageNumber}页】\n${s.content}`)
    const merged = sections.length === 0 ? '文档分析失败，无法提取有效内容' : sections.join('\n\n')
    res.json({ success: true, data: { merged } })
  } catch (error) {
    res.status(500).json({ success: false, error: error instanceof Error ? error.message : '未知错误' })
  }
})

export default router