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

// 动态导入 PDF 处理函数
async function getPdfUtils() {
  try {
    const { extractPdfText, getPdfMetadata } = await import('@/lib/pdf')
    return { extractPdfText, getPdfMetadata }
  } catch (error) {
    console.error('PDF utilities not available:', error)
    return null
  }
}

export interface ImageAnalysisResult {
  pageNumber: number
  imageUrl: string
  content: string
  processedAt: string
}

export interface ParseResult {
  success: boolean
  message: string
  data?: any
}

/**
 * Analyze single image using AI
 */
export async function analyzeImageAction(
  imageUrl: string, 
  pageNumber: number
): Promise<ParseResult> {
  try {
    if (!imageUrl || typeof pageNumber !== 'number') {
      return {
        success: false,
        message: '缺少参数 imageUrl 或 pageNumber'
      }
    }

    // Check image accessibility
    try {
      const headResp = await fetch(imageUrl, { method: 'HEAD' })
      if (!headResp.ok) {
        console.warn(`图片不可直接访问: ${imageUrl} status=${headResp.status}`)
      }
    } catch {
      console.warn('图片可达性检查失败，将直接提交至AI服务解析')
    }

    // 检查 DeepSeek API Key
    const apiKey = process.env.DEEPSEEK_API_KEY
    if (!apiKey) {
      return {
        success: false,
        message: 'DeepSeek API key not configured'
      }
    }

    const model = await getDeepSeekModel(apiKey)
    if (!model) {
      return {
        success: false,
        message: 'DeepSeek model not available'
      }
    }

    const prompt = '请解析这张页面截图中的文本内容，保持原有层级结构，以 Markdown 组织，保留标题、列表、表格与重要强调。若有公式或代码段也请用合适的 Markdown 语法表示。不要加入额外说明。'

    const { text } = await generateText({
      model,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              image: imageUrl,
            },
            {
              type: 'text',
              text: prompt,
            },
          ],
        },
      ],
    })

    const result: ImageAnalysisResult = {
      pageNumber,
      imageUrl,
      content: text || '[分析失败] AI服务返回内容为空',
      processedAt: new Date().toISOString(),
    }

    return {
      success: true,
      message: '图片分析完成',
      data: result
    }
  } catch (error) {
    console.error('Image analysis error:', error)
    return {
      success: false,
      message: error instanceof Error ? error.message : '图片分析失败'
    }
  }
}

/**
 * Analyze multiple images with concurrency control
 */
export async function analyzeImagesAction(
  imageUrls: string[], 
  concurrency: number = 3
): Promise<ParseResult> {
  try {
    if (!Array.isArray(imageUrls) || imageUrls.length === 0) {
      return {
        success: false,
        message: '参数 imageUrls 不能为空数组'
      }
    }

    const results: ImageAnalysisResult[] = []
    
    for (let i = 0; i < imageUrls.length; i += concurrency) {
      const batch = imageUrls.slice(i, i + concurrency)
      const batchPromises = batch.map(async (url, idx) => {
        const result = await analyzeImageAction(url, i + idx + 1)
        return result.success ? result.data : {
          pageNumber: i + idx + 1,
          imageUrl: url,
          content: `[分析失败] ${result.message}`,
          processedAt: new Date().toISOString(),
        }
      })
      
      const batchResults = await Promise.allSettled(batchPromises)
      for (const r of batchResults) {
        if (r.status === 'fulfilled') {
          results.push(r.value)
        } else {
          results.push({
            pageNumber: results.length + 1,
            imageUrl: 'unknown',
            content: `[分析失败] ${r.reason instanceof Error ? r.reason.message : '未知错误'}`,
            processedAt: new Date().toISOString(),
          })
        }
      }
    }

    return {
      success: true,
      message: `成功分析 ${results.length} 张图片`,
      data: results
    }
  } catch (error) {
    console.error('Batch image analysis error:', error)
    return {
      success: false,
      message: error instanceof Error ? error.message : '批量图片分析失败'
    }
  }
}

/**
 * Merge page summaries into a single document
 */
export async function mergeSummariesAction(
  summaries: Array<{ pageNumber: number; content: string }>
): Promise<ParseResult> {
  try {
    if (!Array.isArray(summaries)) {
      return {
        success: false,
        message: '参数 summaries 必须是数组'
      }
    }

    const sorted = [...summaries].sort((a, b) => a.pageNumber - b.pageNumber)
    const sections = sorted
      .filter((s) => s.content && !s.content.startsWith('[分析失败]'))
      .map((s) => `【第${s.pageNumber}页】\n${s.content}`)
    
    const merged = sections.length === 0 
      ? '文档分析失败，无法提取有效内容' 
      : sections.join('\n\n')

    return {
      success: true,
      message: '文档合并完成',
      data: { merged }
    }
  } catch (error) {
    console.error('Merge summaries error:', error)
    return {
      success: false,
      message: error instanceof Error ? error.message : '文档合并失败'
    }
  }
}

/**
 * Parse PDF file and extract text content
 */
export async function parsePdfAction(formData: FormData): Promise<ParseResult> {
  try {
    const file = formData.get('file') as File
    const pagesData = formData.get('pages') as string
    const metadataData = formData.get('metadata') as string

    if (!file) {
      return {
        success: false,
        message: '未找到文件'
      }
    }

    // Use pre-processed data from client if available
    let pages: string[]
    let metadata: any

    if (pagesData && metadataData) {
      // Use client-processed data
      pages = JSON.parse(pagesData)
      metadata = JSON.parse(metadataData)
    } else {
      // Fallback: try server-side processing (will fail gracefully)
      const pdfUtils = await getPdfUtils()
      if (!pdfUtils) {
        return {
          success: false,
          message: 'PDF processing utilities not available. Please ensure JavaScript is enabled.'
        }
      }

      const { extractPdfText, getPdfMetadata } = pdfUtils

      // Convert file to ArrayBuffer
      const arrayBuffer = await file.arrayBuffer()
      
      // Extract text content
      pages = await extractPdfText(arrayBuffer)
      
      // Get metadata
      metadata = await getPdfMetadata(arrayBuffer)
    }

    // Get current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return {
        success: false,
        message: '用户未登录'
      }
    }

    // Save document to database
    const { data: document, error: docError } = await supabase
      .from('documents')
      .insert({
        user_id: user.id,
        filename: file.name,
        status: 'processing',
        metadata: {
          ...metadata,
          fileSize: file.size,
          uploadedAt: new Date().toISOString()
        }
      })
      .select()
      .single()

    if (docError) {
      console.error('Document save error:', docError)
      return {
        success: false,
        message: '文档保存失败'
      }
    }

    // Save pages to database
    const pageInserts = pages.map((content, index) => ({
      document_id: document.id,
      page_number: index + 1,
      content
    }))

    const { error: pagesError } = await supabase
      .from('pages')
      .insert(pageInserts)

    if (pagesError) {
      console.error('Pages save error:', pagesError)
      // Update document status to failed
      await supabase
        .from('documents')
        .update({ status: 'failed' })
        .eq('id', document.id)
      
      return {
        success: false,
        message: '页面内容保存失败'
      }
    }

    // Update document status to completed
    await supabase
      .from('documents')
      .update({ status: 'completed' })
      .eq('id', document.id)

    return {
      success: true,
      message: `PDF解析完成，共${pages.length}页`,
      data: {
        document,
        pages: pages.length,
        metadata
      }
    }
  } catch (error) {
    console.error('PDF parse error:', error)
    return {
      success: false,
      message: error instanceof Error ? error.message : 'PDF解析失败'
    }
  }
}

/**
 * Get user's documents
 */
export async function getUserDocumentsAction(): Promise<ParseResult> {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return {
        success: false,
        message: '用户未登录'
      }
    }

    const { data: documents, error } = await supabase
      .from('documents')
      .select(`
        *,
        pages(count)
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      return {
        success: false,
        message: error.message
      }
    }

    return {
      success: true,
      message: '获取文档列表成功',
      data: documents
    }
  } catch (error) {
    console.error('Get documents error:', error)
    return {
      success: false,
      message: error instanceof Error ? error.message : '获取文档列表失败'
    }
  }
}

/**
 * Get document pages
 */
export async function getDocumentPagesAction(documentId: string): Promise<ParseResult> {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return {
        success: false,
        message: '用户未登录'
      }
    }

    // Verify document ownership
    const { data: document, error: docError } = await supabase
      .from('documents')
      .select('*')
      .eq('id', documentId)
      .eq('user_id', user.id)
      .single()

    if (docError || !document) {
      return {
        success: false,
        message: '文档不存在或无权限访问'
      }
    }

    const { data: pages, error: pagesError } = await supabase
      .from('pages')
      .select('*')
      .eq('document_id', documentId)
      .order('page_number', { ascending: true })

    if (pagesError) {
      return {
        success: false,
        message: pagesError.message
      }
    }

    return {
      success: true,
      message: '获取文档页面成功',
      data: {
        document,
        pages
      }
    }
  } catch (error) {
    console.error('Get document pages error:', error)
    return {
      success: false,
      message: error instanceof Error ? error.message : '获取文档页面失败'
    }
  }
}