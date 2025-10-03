import React, { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Upload as UploadIcon, FileText, X, CheckCircle, AlertCircle } from 'lucide-react'
import { useAppStore } from '../store'
import { supabase } from '../lib/supabase'
import { pdfToImages } from '../lib/pdf'

interface UploadedFile {
  file: File
  id: string
  status: 'uploading' | 'processing' | 'completed' | 'failed'
  progress: number
  error?: string
  parsedResults?: Array<{ pageNumber: number; content: string; imageUrl: string }>
  summary?: string
}

const Upload: React.FC = () => {
  const navigate = useNavigate()
  const { addDocument, setLoading, setError } = useAppStore()
  const [dragActive, setDragActive] = useState(false)
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([])

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    
    const files = Array.from(e.dataTransfer.files)
    handleFiles(files)
  }, [])

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    handleFiles(files)
  }

  const handleFiles = async (files: File[]) => {
    const pdfFiles = files.filter(file => file.type === 'application/pdf')
    
    if (pdfFiles.length === 0) {
      setError('请选择PDF文件')
      return
    }

    for (const file of pdfFiles) {
      const fileId = Math.random().toString(36).substr(2, 9)
      const uploadedFile: UploadedFile = {
        file,
        id: fileId,
        status: 'uploading',
        progress: 0
      }

      setUploadedFiles(prev => [...prev, uploadedFile])
      await processFile(uploadedFile)
    }
  }

  const processFile = async (uploadedFile: UploadedFile) => {
    try {
      // 创建文档记录
      const { data: document, error } = await supabase
        .from('documents')
        .insert({
          filename: uploadedFile.file.name,
          status: 'processing',
          metadata: {
            size: uploadedFile.file.size,
            type: uploadedFile.file.type
          }
        })
        .select()
        .single()

      if (error) throw error
      addDocument(document)

      // 更新uploadedFile的id为数据库生成的document.id
      setUploadedFiles(prev => prev.map(f => 
        f.id === uploadedFile.id 
          ? { ...f, id: document.id }
          : f
      ))
      
      // 使用数据库生成的document.id作为新的uploadedFile.id
      const updatedUploadedFile = { ...uploadedFile, id: document.id }

      // 1) 前端将PDF转成每页图片
      setUploadedFiles(prev => prev.map(f => f.id === document.id ? { ...f, status: 'processing', progress: 0 } : f))
      const images = await pdfToImages(uploadedFile.file)

      // 2) 将图片上传到 Supabase Storage (需手动创建 bucket: doc-pages 并设为 public)
      const publicUrls: string[] = []
      for (let i = 0; i < images.length; i++) {
        const dataUrl = images[i]
        const res = await fetch(dataUrl)
        const blob = await res.blob()
        const filePath = `${document.id}/page-${i + 1}.png`
        const { data: storageRes, error: storageErr } = await supabase.storage.from('doc-pages').upload(filePath, blob, {
          upsert: true,
          contentType: 'image/png',
        })
        if (storageErr) throw storageErr
        const { data: pub } = supabase.storage.from('doc-pages').getPublicUrl(storageRes.path)
        publicUrls.push(pub.publicUrl)
        // 进度更新（上传阶段）
        const progress = Math.round(((i + 1) / (images.length * 2)) * 100)
        setUploadedFiles(prev => prev.map(f => f.id === document.id ? { ...f, progress } : f))
      }

      // 3) 调用后端 Ark 接口逐页解析
      const results: { pageNumber: number; content: string; imageUrl: string }[] = []
      for (let i = 0; i < publicUrls.length; i++) {
        const pageNumber = i + 1
        const imageUrl = publicUrls[i]
        const resp = await fetch('/api/parse/image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageUrl, pageNumber }),
        })
        const json = await resp.json()
        if (!json.success) throw new Error(json.error || '解析失败')
        results.push(json.data)
        // 进度更新（解析阶段）
        const progress = Math.round(50 + ((i + 1) / publicUrls.length) * 50)
        setUploadedFiles(prev => prev.map(f => f.id === document.id ? { ...f, progress } : f))
      }

      // 4) 保存每页解析结果到 pages 表
      for (const r of results) {
        await supabase.from('pages').insert({
          document_id: document.id,
          page_number: r.pageNumber,
          content: r.content,
        })
      }

      // 5) 合并各页Markdown并生成 DeepSeek 总结
      const mergedResp = await fetch('/api/parse/merge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ summaries: results.map(r => ({ pageNumber: r.pageNumber, content: r.content })) }),
      })
      
      if (!mergedResp.ok) {
        throw new Error(`合并内容失败: ${mergedResp.status}`)
      }
      
      const mergedJson = await mergedResp.json()
      const mergedMarkdown: string = mergedJson?.data?.merged || ''

      // 调用总结接口
      const sumResp = await fetch('/api/summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mergedMarkdown }),
      })
      
      if (!sumResp.ok) {
        console.warn(`总结生成失败: ${sumResp.status}，使用默认总结`)
      }
      
      const sumJson = await sumResp.json()
      const summary: string = sumJson?.data?.summary || '文档解析完成，但总结生成失败'

      // 可选：保存一个汇总页记录（page_number=0）
      if (summary) {
        await supabase.from('pages').insert({
          document_id: document.id,
          page_number: 0,
          summary,
        })
      }

      // 6) 更新文档状态为完成
      await supabase.from('documents').update({ status: 'completed' }).eq('id', document.id)
      
      // 保存解析结果到文件状态中
      setUploadedFiles(prev => prev.map(f => 
        f.id === document.id 
          ? { 
              ...f, 
              status: 'completed', 
              progress: 100,
              parsedResults: results,
              summary: summary
            }
          : f
      ))

      // 不再自动跳转，让用户查看解析结果

    } catch (error) {
      console.error('文件处理失败:', error)
      setUploadedFiles(prev => 
        prev.map(f => 
          f.id === document.id 
            ? { 
                ...f, 
                status: 'failed', 
                error: error instanceof Error ? error.message : '处理失败'
              }
            : f
        )
      )
    }
  }

  const removeFile = (fileId: string) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== fileId))
  }

  const getStatusIcon = (status: UploadedFile['status']) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'failed':
        return <AlertCircle className="w-5 h-5 text-red-500" />
      default:
        return <FileText className="w-5 h-5 text-blue-500" />
    }
  }

  const getStatusText = (file: UploadedFile) => {
    switch (file.status) {
      case 'uploading':
        return `上传中... ${file.progress}%`
      case 'processing':
        return `AI解析中... ${file.progress}%`
      case 'completed':
        return '解析完成'
      case 'failed':
        return file.error || '处理失败'
      default:
        return '等待处理'
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* 页面标题 */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            上传PDF文档
          </h1>
          <p className="text-lg text-gray-600">
            上传您的PDF文档，AI将自动解析内容并生成虚拟人设
          </p>
        </div>

        {/* 上传区域 */}
        <div className="bg-white rounded-lg shadow-sm p-8 mb-8">
          <div
            className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
              dragActive 
                ? 'border-blue-500 bg-blue-50' 
                : 'border-gray-300 hover:border-gray-400'
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <UploadIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              拖拽文件到此处或点击上传
            </h3>
            <p className="text-gray-600 mb-6">
              支持PDF格式，单个文件最大50MB
            </p>
            <label className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg cursor-pointer inline-block transition-colors">
              选择文件
              <input
                type="file"
                multiple
                accept=".pdf"
                onChange={handleFileInput}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* 文件列表 */}
        {uploadedFiles.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              文件处理状态
            </h3>
            <div className="space-y-4">
              {uploadedFiles.map((file) => (
                <div key={file.id} className="border border-gray-200 rounded-lg">
                  <div className="flex items-center justify-between p-4">
                    <div className="flex items-center space-x-3">
                      {getStatusIcon(file.status)}
                      <div>
                        <p className="font-medium text-gray-900">{file.file.name}</p>
                        <p className="text-sm text-gray-600">
                          {(file.file.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-900">
                          {getStatusText(file)}
                        </p>
                        {(file.status === 'uploading' || file.status === 'processing') && (
                          <div className="w-32 bg-gray-200 rounded-full h-2 mt-1">
                            <div 
                              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                              style={{ width: `${file.progress}%` }}
                            />
                          </div>
                        )}
                      </div>
                      
                      {file.status !== 'uploading' && file.status !== 'processing' && (
                        <button
                          onClick={() => removeFile(file.id)}
                          className="text-gray-400 hover:text-red-500 transition-colors"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  </div>
                  
                  {/* 显示解析结果 */}
                  {file.status === 'completed' && file.parsedResults && (
                    <div className="border-t border-gray-200 p-4 bg-gray-50">
                      <h4 className="font-medium text-gray-900 mb-3">解析结果</h4>
                      
                      {/* 显示总结 */}
                      {file.summary && (
                        <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                          <h5 className="font-medium text-blue-900 mb-2">文档总结</h5>
                          <div className="text-sm text-blue-800 whitespace-pre-wrap">
                            {file.summary}
                          </div>
                        </div>
                      )}
                      
                      {/* 显示各页解析内容 */}
                      <div className="space-y-3">
                        {file.parsedResults.map((result) => (
                          <div key={result.pageNumber} className="p-3 bg-white rounded border">
                            <h5 className="font-medium text-gray-900 mb-2">
                              第 {result.pageNumber} 页
                            </h5>
                            <div className="text-sm text-gray-700 whitespace-pre-wrap max-h-40 overflow-y-auto">
                              {result.content}
                            </div>
                          </div>
                        ))}
                      </div>
                      
                      {/* 添加跳转按钮 */}
                      <div className="mt-4 pt-3 border-t border-gray-200">
                        <button
                          onClick={() => navigate('/personas', { state: { documentId: file.id } })}
                          className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          生成虚拟人设
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 使用说明 */}
        <div className="mt-8 bg-blue-50 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-3">
            使用说明
          </h3>
          <ul className="space-y-2 text-blue-800">
            <li className="flex items-start">
              <span className="w-2 h-2 bg-blue-600 rounded-full mt-2 mr-3 flex-shrink-0" />
              支持上传PDF格式的文档文件
            </li>
            <li className="flex items-start">
              <span className="w-2 h-2 bg-blue-600 rounded-full mt-2 mr-3 flex-shrink-0" />
              AI将自动解析文档内容，提取关键信息
            </li>
            <li className="flex items-start">
              <span className="w-2 h-2 bg-blue-600 rounded-full mt-2 mr-3 flex-shrink-0" />
              解析完成后将自动跳转到虚拟人设生成页面
            </li>
            <li className="flex items-start">
              <span className="w-2 h-2 bg-blue-600 rounded-full mt-2 mr-3 flex-shrink-0" />
              建议上传内容丰富的文档以获得更好的虚拟人设效果
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}

export default Upload