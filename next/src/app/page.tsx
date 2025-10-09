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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          <Link href="/upload" className="block p-6 bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow">
            <h3 className="text-xl font-semibold text-gray-900 mb-2">📄 文档上传</h3>
            <p className="text-gray-600">上传PDF文档进行解析和处理</p>
          </Link>
          
          <Link href="/summary" className="block p-6 bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow">
            <h3 className="text-xl font-semibold text-gray-900 mb-2">📋 文档总结</h3>
            <p className="text-gray-600">生成文档智能总结，支持批量处理</p>
          </Link>
          
          <Link href="/generate" className="block p-6 bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow">
            <h3 className="text-xl font-semibold text-gray-900 mb-2">✨ 内容生成</h3>
            <p className="text-gray-600">基于角色和文档生成个性化内容</p>
          </Link>
          
          <Link href="/auth/login" className="block p-6 bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow">
            <h3 className="text-xl font-semibold text-gray-900 mb-2">🔐 用户登录</h3>
            <p className="text-gray-600">登录您的账户</p>
          </Link>
          
          <Link href="/auth/register" className="block p-6 bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow">
            <h3 className="text-xl font-semibold text-gray-900 mb-2">📝 用户注册</h3>
            <p className="text-gray-600">创建新的用户账户</p>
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
          <div className="bg-white rounded-lg shadow-md p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">功能特色</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-3">📄 PDF文档解析</h3>
                <ul className="text-gray-600 space-y-2">
                  <li>• 智能PDF文档上传和解析</li>
                  <li>• 自动提取文本和图像内容</li>
                  <li>• 支持多页文档批量处理</li>
                  <li>• 实时解析状态跟踪</li>
                </ul>
              </div>
              
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-3">📋 智能文档总结</h3>
                <ul className="text-gray-600 space-y-2">
                  <li>• AI驱动的文档内容总结</li>
                  <li>• 支持单个和批量文档处理</li>
                  <li>• 结构化总结输出</li>
                  <li>• 多种总结模式选择</li>
                </ul>
              </div>
              
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-3">✨ 个性化内容生成</h3>
                <ul className="text-gray-600 space-y-2">
                  <li>• 基于角色的个性化内容创作</li>
                  <li>• 多种内容类型支持（社交、评测、博客、营销）</li>
                  <li>• 结合文档背景的智能生成</li>
                  <li>• 可自定义角色性格和语言风格</li>
                </ul>
              </div>
              
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-3">🔐 用户认证系统</h3>
                <ul className="text-gray-600 space-y-2">
                  <li>• 安全的用户注册和登录</li>
                  <li>• 个人文档管理</li>
                  <li>• 用户数据隔离保护</li>
                  <li>• 会话状态管理</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}