'use server'

import { generateText } from 'ai'
import { supabase } from '@/lib/supabase'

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

export interface SummaryResult {
  success: boolean
  data?: {
    summary: string
  }
  error?: string
}

/**
 * 生成文档总结的Server Action
 * @param mergedMarkdown - 合并后的Markdown内容
 * @returns 总结结果
 */
export async function generateSummaryAction(mergedMarkdown: string): Promise<SummaryResult> {
  try {
    if (!mergedMarkdown || typeof mergedMarkdown !== 'string') {
      return { success: false, error: '缺少参数 mergedMarkdown' }
    }

    const apiKey = process.env.DEEPSEEK_API_KEY
    if (!apiKey) {
      // 如果没有配置DeepSeek API Key，返回一个简单的总结
      const simpleSummary = `# 文档总结\n\n基于上传的文档内容，系统已完成解析。\n\n## 主要内容\n${mergedMarkdown.substring(0, 200)}...\n\n*注：如需更详细的AI总结，请配置DEEPSEEK_API_KEY环境变量。*`
      return { success: true, data: { summary: simpleSummary } }
    }
    
    const model = await getDeepSeekModel(apiKey)
    if (!model) {
      // 如果DeepSeek provider未安装，也返回简单总结
      const simpleSummary = `# 文档总结\n\n基于上传的文档内容，系统已完成解析。\n\n## 主要内容\n${mergedMarkdown.substring(0, 200)}...\n\n*注：DeepSeek provider未安装，显示简化总结。*`
      return { success: true, data: { summary: simpleSummary } }
    }
    
    const { text } = await generateText({
      model,
      system:
        '你是一名技术写作助手，请基于输入的Markdown内容，进行结构化总结，给出关键要点、章节纲要与行动建议。输出使用中文，格式保持为 Markdown。',
      prompt: mergedMarkdown,
    })

    return { success: true, data: { summary: text } }
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : '未知错误' 
    }
  }
}

/**
 * 批量生成多个文档的总结
 * @param documents - 文档数组，每个包含id和content
 * @returns 批量总结结果
 */
export async function batchGenerateSummaryAction(
  documents: Array<{ id: string; content: string }>
): Promise<{
  success: boolean
  data?: Array<{ id: string; summary: string }>
  error?: string
}> {
  try {
    const results = await Promise.all(
      documents.map(async (doc) => {
        const result = await generateSummaryAction(doc.content)
        return {
          id: doc.id,
          summary: result.success ? result.data?.summary || '' : `错误: ${result.error}`
        }
      })
    )

    return { success: true, data: results }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '批量总结失败'
    }
  }
}