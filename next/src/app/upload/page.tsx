'use client'

import React, { useState, useTransition } from 'react'
import { parsePdfAction, getUserDocumentsAction } from '../actions/parse'
import { useRouter } from 'next/navigation'
import { formatFileSize } from '@/lib/utils'

interface Document {
  id: string
  filename: string
  status: string
  metadata?: any
  created_at: string
  pages: { count: number }[]
}

export default function UploadPage() {
  const [isPending, startTransition] = useTransition()
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)
  const [documents, setDocuments] = useState<Document[]>([])
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const router = useRouter()

  const loadDocuments = async () => {
    const result = await getUserDocumentsAction()
    if (result.success) {
      setDocuments(result.data || [])
    }
  }

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      if (file.type !== 'application/pdf') {
        setMessage('只支持PDF文件格式')
        setIsError(true)
        return
      }
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        setMessage('文件大小不能超过10MB')
        setIsError(true)
        return
      }
      setSelectedFile(file)
      setMessage('')
      setIsError(false)
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) {
      setMessage('请选择PDF文件')
      setIsError(true)
      return
    }

    startTransition(async () => {
      try {
        // Import PDF utilities dynamically on client side
        const { extractPdfText, getPdfMetadata } = await import('@/lib/pdf')
        
        // Process PDF on client side
        const arrayBuffer = await selectedFile.arrayBuffer()
        
        // Create copies of ArrayBuffer to prevent detachment issues
        const copyArrayBuffer = (buffer: ArrayBuffer) => {
          const copy = new ArrayBuffer(buffer.byteLength)
          new Uint8Array(copy).set(new Uint8Array(buffer))
          return copy
        }
        
        const pages = await extractPdfText(copyArrayBuffer(arrayBuffer))
        const metadata = await getPdfMetadata(copyArrayBuffer(arrayBuffer))
        
        // Create form data with processed content
        const formData = new FormData()
        formData.append('file', selectedFile)
        formData.append('pages', JSON.stringify(pages))
        formData.append('metadata', JSON.stringify(metadata))

        const result = await parsePdfAction(formData)
        setMessage(result.message)
        setIsError(!result.success)
        
        if (result.success) {
          setSelectedFile(null)
          // Reset file input
          const fileInput = document.getElementById('file-input') as HTMLInputElement
          if (fileInput) fileInput.value = ''
          
          // Reload documents list
          await loadDocuments()
        }
      } catch (error) {
        console.error('PDF processing error:', error)
        setMessage('PDF处理失败: ' + (error as Error).message)
        setIsError(true)
      }
    })
  }

  // Load documents on component mount
  React.useEffect(() => {
    loadDocuments()
  }, [])

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-6">
              文档上传与解析
            </h1>

            {/* Upload Section */}
            <div className="mb-8">
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
                <div className="text-center">
                  <svg
                    className="mx-auto h-12 w-12 text-gray-400"
                    stroke="currentColor"
                    fill="none"
                    viewBox="0 0 48 48"
                  >
                    <path
                      d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <div className="mt-4">
                    <label htmlFor="file-input" className="cursor-pointer">
                      <span className="mt-2 block text-sm font-medium text-gray-900">
                        {selectedFile ? selectedFile.name : '选择PDF文件上传'}
                      </span>
                      {selectedFile && (
                        <span className="mt-1 block text-xs text-gray-500">
                          {formatFileSize(selectedFile.size)}
                        </span>
                      )}
                    </label>
                    <input
                      id="file-input"
                      name="file-input"
                      type="file"
                      accept=".pdf"
                      className="sr-only"
                      onChange={handleFileSelect}
                    />
                  </div>
                  <p className="mt-2 text-xs text-gray-500">
                    支持PDF格式，最大10MB
                  </p>
                </div>
              </div>

              {selectedFile && (
                <div className="mt-4">
                  <button
                    onClick={handleUpload}
                    disabled={isPending}
                    className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isPending ? '解析中...' : '开始解析'}
                  </button>
                </div>
              )}

              {message && (
                <div className={`mt-4 text-sm text-center ${isError ? 'text-red-600' : 'text-green-600'}`}>
                  {message}
                </div>
              )}
            </div>

            {/* Documents List */}
            <div>
              <h2 className="text-lg font-medium text-gray-900 mb-4">
                我的文档
              </h2>
              
              {documents.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  暂无文档，请上传PDF文件开始解析
                </div>
              ) : (
                <div className="space-y-3">
                  {documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer"
                      onClick={() => router.push(`/documents/${doc.id}`)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h3 className="text-sm font-medium text-gray-900">
                            {doc.filename}
                          </h3>
                          <div className="mt-1 flex items-center space-x-4 text-xs text-gray-500">
                            <span>
                              状态: {doc.status === 'completed' ? '已完成' : 
                                    doc.status === 'processing' ? '处理中' : 
                                    doc.status === 'failed' ? '失败' : '上传中'}
                            </span>
                            <span>
                              页数: {doc.pages?.[0]?.count || 0}
                            </span>
                            <span>
                              上传时间: {new Date(doc.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            doc.status === 'completed' ? 'bg-green-100 text-green-800' :
                            doc.status === 'processing' ? 'bg-yellow-100 text-yellow-800' :
                            doc.status === 'failed' ? 'bg-red-100 text-red-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {doc.status === 'completed' ? '✓' : 
                             doc.status === 'processing' ? '⏳' : 
                             doc.status === 'failed' ? '✗' : '📤'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 text-center">
              <a
                href="/"
                className="font-medium text-indigo-600 hover:text-indigo-500"
              >
                ← 返回首页
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}