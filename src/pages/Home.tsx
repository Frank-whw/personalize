import React from 'react'
import { Link } from 'react-router-dom'
import { Upload, Users, FileText, Zap, Shield, Star } from 'lucide-react'

const Home: React.FC = () => {
  const features = [
    {
      icon: <Upload className="w-8 h-8 text-blue-600" />,
      title: 'PDF智能解析',
      description: '上传PDF文档，AI自动提取关键信息和内容结构'
    },
    {
      icon: <Users className="w-8 h-8 text-blue-600" />,
      title: '虚拟人生成',
      description: '基于文档内容生成多种角色的虚拟人设'
    },
    {
      icon: <FileText className="w-8 h-8 text-blue-600" />,
      title: '个性化内容',
      description: '根据虚拟人设生成符合角色特点的个性化内容'
    },
    {
      icon: <Zap className="w-8 h-8 text-blue-600" />,
      title: '快速生成',
      description: 'AI驱动的快速内容生成，提高创作效率'
    },
    {
      icon: <Shield className="w-8 h-8 text-blue-600" />,
      title: '安全可靠',
      description: '企业级安全保障，保护您的数据隐私'
    },
    {
      icon: <Star className="w-8 h-8 text-blue-600" />,
      title: '高质量输出',
      description: '基于先进AI模型，确保内容质量和相关性'
    }
  ]

  const steps = [
    {
      step: '01',
      title: '上传PDF文档',
      description: '将您的PDF文档上传到平台，支持多种格式'
    },
    {
      step: '02', 
      title: 'AI智能解析',
      description: '系统自动解析文档内容，提取关键信息'
    },
    {
      step: '03',
      title: '生成虚拟人设',
      description: '基于文档内容创建多种角色的虚拟人设'
    },
    {
      step: '04',
      title: '创作个性化内容',
      description: '选择虚拟人设，生成符合角色特点的内容'
    }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* 导航栏 */}
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <h1 className="text-2xl font-bold text-blue-600">PersonaGen</h1>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Link
                to="/login"
                className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium"
              >
                登录
              </Link>
              <Link
                to="/register"
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                注册
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* 英雄区域 */}
      <section className="relative py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
            AI驱动的
            <span className="text-blue-600">个性化内容</span>
            生成平台
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
            上传PDF文档，AI自动解析并生成虚拟人设，创作符合不同角色特点的个性化内容。
            让内容创作更智能、更高效。
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/upload"
              className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg text-lg font-medium transition-colors"
            >
              开始使用
            </Link>
            <Link
              to="/demo"
              className="border border-blue-600 text-blue-600 hover:bg-blue-50 px-8 py-3 rounded-lg text-lg font-medium transition-colors"
            >
              查看演示
            </Link>
          </div>
        </div>
      </section>

      {/* 功能特性 */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              强大的功能特性
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              集成先进AI技术，为您提供全方位的内容生成解决方案
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="bg-gray-50 p-6 rounded-xl hover:shadow-lg transition-shadow">
                <div className="mb-4">{feature.icon}</div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 工作流程 */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              简单四步，轻松创作
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              从文档上传到内容生成，全程AI自动化处理
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, index) => (
              <div key={index} className="text-center">
                <div className="bg-blue-600 text-white w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                  {step.step}
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {step.title}
                </h3>
                <p className="text-gray-600">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA区域 */}
      <section className="py-20 bg-blue-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            准备开始您的内容创作之旅？
          </h2>
          <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
            立即注册，体验AI驱动的个性化内容生成平台
          </p>
          <Link
            to="/register"
            className="bg-white text-blue-600 hover:bg-gray-100 px-8 py-3 rounded-lg text-lg font-medium transition-colors inline-block"
          >
            免费注册
          </Link>
        </div>
      </section>

      {/* 页脚 */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-2xl font-bold text-blue-400 mb-4">PersonaGen</h3>
              <p className="text-gray-400">
                AI驱动的个性化内容生成平台，让创作更智能、更高效。
              </p>
            </div>
            <div>
              <h4 className="text-lg font-semibold mb-4">产品</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link to="/features" className="hover:text-white">功能特性</Link></li>
                <li><Link to="/pricing" className="hover:text-white">价格方案</Link></li>
                <li><Link to="/demo" className="hover:text-white">产品演示</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-lg font-semibold mb-4">支持</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link to="/help" className="hover:text-white">帮助中心</Link></li>
                <li><Link to="/contact" className="hover:text-white">联系我们</Link></li>
                <li><Link to="/api" className="hover:text-white">API文档</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-lg font-semibold mb-4">公司</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link to="/about" className="hover:text-white">关于我们</Link></li>
                <li><Link to="/privacy" className="hover:text-white">隐私政策</Link></li>
                <li><Link to="/terms" className="hover:text-white">服务条款</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2024 PersonaGen. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default Home