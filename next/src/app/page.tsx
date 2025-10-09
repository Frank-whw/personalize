'use client'

import { useState, useTransition } from 'react'
import { generateContentAction } from './actions/generate'
import Link from 'next/link'

export default function HomePage() {
  const [content, setContent] = useState('')
  const [result, setResult] = useState('')
  const [isPending, startTransition] = useTransition()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    startTransition(async () => {
      const response = await generateContentAction(content)
      setResult(response.content || response.error || 'No response')
    })
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Navigation */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            个性化内容生成平台
          </h1>
          <div className="flex justify-center space-x-4">
            <Link
              href="/upload"
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
            >
              📄 文档上传与解析
            </Link>
            <Link
              href="/auth/login"
              className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
            >
              🔐 用户登录
            </Link>
            <Link
              href="/auth/register"
              className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
            >
              📝 用户注册
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* AI Content Generator */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6">
              AI 内容生成器
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="content" className="block text-sm font-medium text-gray-700">
                  输入您的提示词:
                </label>
                <textarea
                  id="content"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  rows={4}
                  placeholder="在这里输入您的内容提示词..."
                  required
                />
              </div>
              
              <button
                type="submit"
                disabled={isPending}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
              >
                {isPending ? '生成中...' : '生成内容'}
              </button>
            </form>

            {result && (
              <div className="mt-6 p-4 bg-gray-100 rounded-md">
                <h3 className="text-sm font-medium text-gray-900 mb-2">生成的内容:</h3>
                <p className="text-sm text-gray-700 whitespace-pre-wrap">{result}</p>
              </div>
            )}
          </div>

          {/* Feature Overview */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6">
              平台功能
            </h2>
            
            <div className="space-y-4">
              <div className="border-l-4 border-indigo-500 pl-4">
                <h3 className="text-lg font-medium text-gray-900">PDF 文档解析</h3>
                <p className="text-sm text-gray-600">
                  上传PDF文档，自动提取文本内容和图像，使用AI进行智能分析
                </p>
              </div>
              
              <div className="border-l-4 border-green-500 pl-4">
                <h3 className="text-lg font-medium text-gray-900">用户认证系统</h3>
                <p className="text-sm text-gray-600">
                  安全的用户注册、登录功能，保护您的个人数据和文档
                </p>
              </div>
              
              <div className="border-l-4 border-purple-500 pl-4">
                <h3 className="text-lg font-medium text-gray-900">AI 内容生成</h3>
                <p className="text-sm text-gray-600">
                  基于DeepSeek AI模型，生成高质量的个性化内容
                </p>
              </div>
              
              <div className="border-l-4 border-orange-500 pl-4">
                <h3 className="text-lg font-medium text-gray-900">文档管理</h3>
                <p className="text-sm text-gray-600">
                  查看和管理您上传的所有文档，追踪处理状态
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}