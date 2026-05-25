import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Template } from '../types';
import { shareApi } from '../services/api';

export default function ShareTemplate() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const [template, setTemplate] = useState<Template | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (code) {
      loadSharedTemplate();
    }
  }, [code]);

  async function loadSharedTemplate() {
    if (!code) return;
    const response = await shareApi.getByCode(code);
    if (response.success && response.data) {
      setTemplate(response.data.template);
    }
    setLoading(false);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-xl text-gray-500">加载中...</div>
      </div>
    );
  }

  if (!template) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <p className="text-xl text-gray-500 mb-4">分享链接无效或已过期</p>
        <button
          onClick={() => navigate('/')}
          className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
        >
          返回首页
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="bg-white rounded-2xl shadow-sm p-8">
          <div className="mb-6">
            <span className="text-4xl mr-3">{template.icon}</span>
            <span className="inline-block px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm mb-2">
              分享的模板
            </span>
            <h1 className="text-3xl font-bold text-gray-800">{template.name}</h1>
            <p className="text-gray-600 mt-2">{template.description}</p>
          </div>

          <div className="border-t pt-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">模板字段</h2>
            <div className="grid grid-cols-2 gap-4">
              {template.fields.map((field) => (
                <div key={field.id} className="p-4 bg-gray-50 rounded-xl">
                  <p className="font-medium text-gray-800">{field.label}</p>
                  <p className="text-sm text-gray-500">类型: {field.type}</p>
                  <p className="text-sm text-gray-500">
                    {field.required ? '必填' : '可选'} · 步骤 {field.step}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 flex gap-4">
            <button
              onClick={() => navigate(`/form/${template.id}`)}
              className="flex-1 px-6 py-3 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors font-medium"
            >
              使用此模板创建合同
            </button>
            <button
              onClick={() => navigate('/')}
              className="px-6 py-3 border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors"
            >
              返回首页
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
