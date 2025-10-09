'use client'

import { useState, useEffect } from 'react'
import { generateSummaryAction, batchGenerateSummaryAction } from '../actions/summary'
import { getUserDocumentsAction } from '../actions/parse'

interface Document {
  id: string
  filename: string
  status: string
  created_at: string
  summary?: string
}

interface SummaryResult {
  success: boolean
  summary?: string
  source?: string
  error?: string
}

export default function SummaryPage() {
  const [documents, setDocuments] = useState<Document[]>([])
  const [selectedDocuments, setSelectedDocuments] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [batchLoading, setBatchLoading] = useState(false)
  const [summaryResults, setSummaryResults] = useState<Record<string, SummaryResult>>({})

  // 加载用户文档
  useEffect(() => {
    loadDocuments()
  }, [])

  const loadDocuments = async () => {
    try {
      const result = await getUserDocumentsAction()
      if (result.success && result.documents) {
        setDocuments(result.documents)
      }
    } catch (error) {
      console.error('加载文档失败:', error)
    }
  }

  // 生成单个文档总结
  const generateSingleSummary = async (documentId: string) => {
    setLoading(true)
    try {
      const document = documents.find(doc => doc.id === documentId)
      if (!document) return

      // 这里应该获取文档的实际内容，暂时使用文档信息作为示例
      const content = `文档名称: ${document.filename}\n状态: ${document.status}\n创建时间: ${document.created_at}`
      
      const result = await generateSummaryAction(content)
      setSummaryResults(prev => ({
        ...prev,
        [documentId]: result
      }))
    } catch (error) {
      console.error('生成总结失败:', error)
      setSummaryResults(prev => ({
        ...prev,
        [documentId]: {
          success: false,
          error: '生成总结失败，请稍后重试'
        }
      }))
    } finally {
      setLoading(false)
    }
  }

  // 批量生成总结
  const generateBatchSummary = async () => {
    if (selectedDocuments.length === 0) {
      alert('请选择要生成总结的文档')
      return
    }

    setBatchLoading(true)
    try {
      const documentsToSummarize = selectedDocuments.map(docId => {
        const doc = documents.find(d => d.id === docId)
        return {
          id: docId,
          content: `文档名称: ${doc?.filename}\n状态: ${doc?.status}\n创建时间: ${doc?.created_at}`
        }
      })

      const results = await batchGenerateSummaryAction(documentsToSummarize)
      
      // 更新总结结果
      const newResults: Record<string, SummaryResult> = {}
      results.forEach((result, index) => {
        newResults[selectedDocuments[index]] = result
      })
      
      setSummaryResults(prev => ({
        ...prev,
        ...newResults
      }))
      
      setSelectedDocuments([])
    } catch (error) {
      console.error('批量生成总结失败:', error)
    } finally {
      setBatchLoading(false)
    }
  }

  // 切换文档选择状态
  const toggleDocumentSelection = (documentId: string) => {
    setSelectedDocuments(prev => 
      prev.includes(documentId) 
        ? prev.filter(id => id !== documentId)
        : [...prev, documentId]
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">文档总结</h1>
        
        {/* 批量操作区域 */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-800">批量总结</h2>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">
                已选择 {selectedDocuments.length} 个文档
              </span>
              <button
                onClick={generateBatchSummary}
                disabled={batchLoading || selectedDocuments.length === 0}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {batchLoading ? '生成中...' : '批量生成总结'}
              </button>
            </div>
          </div>
          
          {selectedDocuments.length > 0 && (
            <div className="text-sm text-gray-600">
              <p>选中的文档:</p>
              <ul className="list-disc list-inside mt-2">
                {selectedDocuments.map(docId => {
                  const doc = documents.find(d => d.id === docId)
                  return (
                    <li key={docId}>{doc?.filename}</li>
                  )
                })}
              </ul>
            </div>
          )}
        </div>

        {/* 文档列表 */}
        <div className="space-y-6">
          {documents.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500 text-lg">暂无文档</p>
              <p className="text-gray-400 mt-2">
                请先到 <a href="/upload" className="text-blue-600 hover:underline">上传页面</a> 上传文档
              </p>
            </div>
          ) : (
            documents.map(document => (
              <div key={document.id} className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={selectedDocuments.includes(document.id)}
                      onChange={() => toggleDocumentSelection(document.id)}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                    />
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">
                        {document.filename}
                      </h3>
                      <div className="flex items-center space-x-4 mt-1">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          document.status === 'completed' 
                            ? 'bg-green-100 text-green-800'
                            : document.status === 'processing'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {document.status}
                        </span>
                        <span className="text-sm text-gray-500">
                          {new Date(document.created_at).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => generateSingleSummary(document.id)}
                    disabled={loading}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                  >
                    {loading ? '生成中...' : '生成总结'}
                  </button>
                </div>

                {/* 总结结果 */}
                {summaryResults[document.id] && (
                  <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                    {summaryResults[document.id].success ? (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium text-gray-900">文档总结</h4>
                          <span className="text-xs text-gray-500">
                            来源: {summaryResults[document.id].source === 'deepseek_ai' ? 'AI生成' : '简单总结'}
                          </span>
                        </div>
                        <div className="prose prose-sm max-w-none">
                          <div className="whitespace-pre-wrap text-gray-700">
                            {summaryResults[document.id].summary}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-red-600">
                        <p className="font-medium">生成失败</p>
                        <p className="text-sm mt-1">{summaryResults[document.id].error}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}