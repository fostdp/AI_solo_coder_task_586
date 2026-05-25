import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Template } from '../types';
import { templateApi } from '../services/api';

export default function Home() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadTemplates();
  }, []);

  async function loadTemplates() {
    const response = await templateApi.getAll();
    if (response.success && response.data) {
      setTemplates(response.data);
    }
    setLoading(false);
  }

  const filteredTemplates = templates.filter(t =>
    t.name.includes(searchTerm) ||
    t.description.includes(searchTerm) ||
    t.category.includes(searchTerm)
  );

  const features = [
    {
      icon: '✍️',
      title: '手写签名',
      description: '在线签署合同，支持手写签名嵌入',
      color: 'from-purple-500 to-purple-600',
    },
    {
      icon: '👥',
      title: '协作编辑',
      description: '多人实时协作，共同编辑合同模板',
      color: 'from-blue-500 to-blue-600',
    },
    {
      icon: '🔗',
      title: '模板分享',
      description: '生成分享链接，快速分享模板给他人',
      color: 'from-green-500 to-green-600',
    },
    {
      icon: '⏰',
      title: '到期提醒',
      description: '智能提醒合同到期，自动生成续约模板',
      color: 'from-orange-500 to-orange-600',
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-xl text-gray-500">加载中...</div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-primary mb-4 font-serif">
          选择合同模板
        </h1>
        <p className="text-gray-600 text-lg">
          快速创建专业、规范的合同文档
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
        {features.map((feature, index) => (
          <div
            key={index}
            className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
            onClick={() => {
              if (feature.title === '到期提醒') navigate('/reminders');
            }}
          >
            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-4`}>
              <span className="text-2xl">{feature.icon}</span>
            </div>
            <h3 className="font-semibold text-gray-800 mb-1">{feature.title}</h3>
            <p className="text-sm text-gray-500">{feature.description}</p>
          </div>
        ))}
      </div>

      <div className="max-w-md mx-auto mb-10">
        <input
          type="text"
          placeholder="搜索模板..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="w-full px-5 py-3 rounded-xl border border-gray-200 focus:border-secondary focus:ring-2 focus:ring-secondary/20 outline-none transition-all"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTemplates.map((template) => (
          <div key={template.id} className="group">
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden transform transition-all duration-300 group-hover:scale-[1.02] group-hover:shadow-xl border border-gray-100">
              <div className="bg-gradient-to-br from-primary to-primary/80 p-6 text-white">
                <span className="text-5xl mb-4 block">{template.icon}</span>
                <h3 className="text-xl font-bold font-serif">{template.name}</h3>
              </div>
              <div className="p-6">
                <p className="text-gray-600 mb-4 line-clamp-2">
                  {template.description}
                </p>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-block px-3 py-1 bg-secondary/10 text-secondary rounded-full text-sm font-medium">
                      {template.category}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to={`/form/${template.id}`}
                      className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 transition-colors text-center"
                    >
                      开始填写
                    </Link>
                    <Link
                      to={`/collaboration/${template.id}`}
                      className="px-4 py-2 bg-secondary text-primary rounded-xl text-sm font-medium hover:bg-secondary/90 transition-colors text-center"
                    >
                      协作编辑
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredTemplates.length === 0 && (
        <div className="text-center py-16">
          <span className="text-6xl mb-4 block">🔍</span>
          <p className="text-gray-500 text-lg">未找到匹配的模板</p>
        </div>
      )}
    </div>
  );
}
