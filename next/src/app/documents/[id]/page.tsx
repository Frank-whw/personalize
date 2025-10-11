'use client'

import { useState, useEffect, use } from 'react'
import { getDocumentPagesAction } from '../../actions/parse'
import { useRouter } from 'next/navigation'
import Image from 'next/image'

interface Page {
  id: string
  page_number: number
  image_url?: string
  text_content?: string
  analysis_result?: any
  created_at: string
}

interface Document {
  id: string
  filename: string
  status: string
  metadata?: any
  created_at: string
}

export default function DocumentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const [document, setDocument] = useState<Document | null>(null)
  const [pages, setPages] = useState<Page[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedPage, setSelectedPage] = useState<Page | null>(null)
  const router = useRouter()

  useEffect(() => {
    const loadDocumentPages = async () => {
      try {
        setLoading(true)
        const result = await getDocumentPagesAction(resolvedParams.id)
        
        if (result.success && result.data) {
          setDocument(result.data.document)
          setPages(result.data.pages || [])
        } else {
          setError(result.message || '加载文档失败')
        }
      } catch (err) {
        setError('加载文档时发生错误')
      } finally {
        setLoading(false)
      }
    }

    loadDocumentPages()
  }, [resolvedParams.id])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">加载中...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => router.push('/upload')}
            className="text-indigo-600 hover:text-indigo-500"
          >
            返回上传页面
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {document?.filename}
                </h1>
                <div className="mt-1 flex items-center space-x-4 text-sm text-gray-500">
                  <span>
                    状态: {document?.status === 'completed' ? '已完成' : 
                          document?.status === 'processing' ? '处理中' : 
                          document?.status === 'failed' ? '失败' : '上传中'}
                  </span>
                  <span>页数: {pages.length}</span>
                  <span>
                    上传时间: {document?.created_at ? new Date(document.created_at).toLocaleString() : ''}
                  </span>
                </div>
              </div>
              <button
                onClick={() => router.push('/upload')}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                ← 返回上传页面
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {pages.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">该文档暂无页面内容</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Pages List */}
            <div className="lg:col-span-1">
              <h2 className="text-lg font-medium text-gray-900 mb-4">页面列表</h2>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {pages.map((page) => (
                  <div
                    key={page.id}
                    onClick={() => setSelectedPage(page)}
                    className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                      selectedPage?.id === page.id
                        ? 'border-indigo-500 bg-indigo-50'
                        : 'border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-900">
                        第 {page.page_number} 页
                      </span>
                      {page.analysis_result && (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          已分析
                        </span>
                      )}
                    </div>
                    {page.text_content && (
                      <p className="mt-1 text-xs text-gray-500 truncate">
                        {page.text_content.substring(0, 50)}...
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Page Detail */}
            <div className="lg:col-span-2">
              {selectedPage ? (
                <div className="bg-white rounded-lg shadow p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    第 {selectedPage.page_number} 页详情
                  </h3>

                  {/* Page Image */}
                  {selectedPage.image_url && (
                    <div className="mb-6">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">页面图像</h4>
                      <div className="border border-gray-200 rounded-lg overflow-hidden">
                        <Image
                          src={selectedPage.image_url}
                          alt={`第 ${selectedPage.page_number} 页`}
                          width={600}
                          height={800}
                          className="w-full h-auto"
                        />
                      </div>
                    </div>
                  )}

                  {/* Text Content */}
                  {selectedPage.text_content && (
                    <div className="mb-6">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">文本内容</h4>
                      <div className="bg-gray-50 rounded-lg p-4 max-h-64 overflow-y-auto">
                        <pre className="text-sm text-gray-800 whitespace-pre-wrap">
                          {selectedPage.text_content}
                        </pre>
                      </div>
                    </div>
                  )}

                  {/* Analysis Result */}
                  {selectedPage.analysis_result && (
                    <div className="mb-6">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">AI分析结果</h4>
                      <div className="bg-blue-50 rounded-lg p-4">
                        <pre className="text-sm text-blue-800 whitespace-pre-wrap">
                          {typeof selectedPage.analysis_result === 'string' 
                            ? selectedPage.analysis_result 
                            : JSON.stringify(selectedPage.analysis_result, null, 2)}
                        </pre>
                      </div>
                    </div>
                  )}

                  <div className="text-xs text-gray-500">
                    创建时间: {new Date(selectedPage.created_at).toLocaleString()}
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-lg shadow p-6 text-center text-gray-500">
                  <p>请从左侧选择一个页面查看详情</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}