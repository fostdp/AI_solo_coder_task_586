import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Template, TemplateField, CollaborationSession } from '../types';
import { templateApi, collaborationApi } from '../services/api';

export default function Collaboration() {
  const { templateId } = useParams<{ templateId: string }>();
  const navigate = useNavigate();
  const [template, setTemplate] = useState<Template | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [collaborators, setCollaborators] = useState<CollaborationSession[]>([]);
  const [userName, setUserName] = useState('');
  const [showNameInput, setShowNameInput] = useState(true);
  const [loading, setLoading] = useState(true);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareCode, setShareCode] = useState('');

  useEffect(() => {
    if (templateId) {
      loadTemplate();
    }
    return () => {
      if (sessionId && templateId) {
        collaborationApi.leave(templateId, sessionId);
      }
    };
  }, [templateId]);

  async function loadTemplate() {
    if (!templateId) return;
    const response = await templateApi.getById(templateId);
    if (response.success && response.data) {
      setTemplate(response.data);
    }
    setLoading(false);
  }

  async function handleJoin() {
    if (!templateId || !userName.trim()) return;
    
    const response = await collaborationApi.join(templateId, userName);
    if (response.success && response.data) {
      setSessionId(response.data.sessionId);
      setCollaborators(response.data.collaborators);
      setShowNameInput(false);
    }
  }

  async function handleSave() {
    if (!templateId || !template) return;
    
    const response = await collaborationApi.save(templateId, template);
    if (response.success && response.data) {
      setTemplate(response.data);
      alert('保存成功！');
    }
  }

  async function handleShare() {
    if (!templateId) return;
    
    const response = await templateApi.createShare(templateId, {
      permissions: 'edit',
      collaborators: [],
    });
    if (response.success && response.data) {
      setShareCode(response.data.shareCode);
      setShowShareModal(true);
    }
  }

  function updateField(index: number, key: keyof TemplateField, value: any) {
    if (!template) return;
    const newFields = [...template.fields];
    newFields[index] = { ...newFields[index], [key]: value };
    setTemplate({ ...template, fields: newFields });
  }

  function addField() {
    if (!template) return;
    const newField: TemplateField = {
      id: Date.now().toString(),
      name: `field_${Date.now()}`,
      label: '新字段',
      type: 'text',
      step: 1,
      required: false,
    };
    setTemplate({ ...template, fields: [...template.fields, newField] });
  }

  function removeField(index: number) {
    if (!template) return;
    const newFields = template.fields.filter((_, i) => i !== index);
    setTemplate({ ...template, fields: newFields });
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
        <p className="text-xl text-gray-500 mb-4">模板不存在</p>
        <button
          onClick={() => navigate('/')}
          className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
        >
          返回首页
        </button>
      </div>
    );
  }

  if (showNameInput) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-sm p-8 w-full max-w-md">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">加入协作编辑</h2>
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              您的昵称
            </label>
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="请输入您的昵称"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
            />
          </div>
          <button
            onClick={handleJoin}
            disabled={!userName.trim()}
            className="w-full px-6 py-3 bg-primary text-white rounded-xl hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
          >
            加入协作
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-white shadow-sm py-4 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold text-gray-800">协作编辑 - {template.name}</h1>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
              <span className="text-sm text-gray-600">
                {collaborators.length} 人在线
              </span>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => navigate('/')}
              className="px-4 py-2 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors"
            >
              返回
            </button>
            <button
              onClick={handleShare}
              className="px-4 py-2 bg-secondary text-primary rounded-lg hover:bg-secondary/90 transition-colors font-medium"
            >
              分享模板
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors font-medium"
            >
              保存更改
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2 space-y-6">
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">基本信息</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    模板名称
                  </label>
                  <input
                    type="text"
                    value={template.name}
                    onChange={(e) => setTemplate({ ...template, name: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    描述
                  </label>
                  <textarea
                    value={template.description}
                    onChange={(e) => setTemplate({ ...template, description: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all resize-none"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-800">字段配置</h2>
                <button
                  onClick={addField}
                  className="px-4 py-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors text-sm font-medium"
                >
                  + 添加字段
                </button>
              </div>
              <div className="space-y-4">
                {template.fields.map((field, index) => (
                  <div key={field.id} className="p-4 bg-gray-50 rounded-xl">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">字段标签</label>
                          <input
                            type="text"
                            value={field.label}
                            onChange={(e) => updateField(index, 'label', e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">字段名称</label>
                          <input
                            type="text"
                            value={field.name}
                            onChange={(e) => updateField(index, 'name', e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">类型</label>
                          <select
                            value={field.type}
                            onChange={(e) => updateField(index, 'type', e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                          >
                            <option value="text">单行文本</option>
                            <option value="textarea">多行文本</option>
                            <option value="number">数字</option>
                            <option value="date">日期</option>
                            <option value="select">下拉选择</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">步骤</label>
                          <input
                            type="number"
                            value={field.step}
                            onChange={(e) => updateField(index, 'step', parseInt(e.target.value))}
                            className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                          />
                        </div>
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={field.required}
                            onChange={(e) => updateField(index, 'required', e.target.checked)}
                            className="rounded text-primary focus:ring-primary"
                          />
                          必填
                        </label>
                        <button
                          onClick={() => removeField(index)}
                          className="px-3 py-1 text-red-600 hover:bg-red-50 rounded-lg text-sm transition-colors"
                        >
                          删除
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">合同内容模板</h2>
              <p className="text-sm text-gray-500 mb-4">
                使用 {'{字段名}'} 语法插入变量，例如 {'{甲方姓名}'}
              </p>
              <textarea
                value={template.contentTemplate}
                onChange={(e) => setTemplate({ ...template, contentTemplate: e.target.value })}
                rows={15}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all resize-none font-mono text-sm"
              />
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">在线协作者</h2>
              <div className="space-y-3">
                {collaborators.map((collaborator) => (
                  <div key={collaborator.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                    <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                      <span className="text-primary font-medium">
                        {collaborator.userName.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-800">{collaborator.userName}</p>
                      <p className="text-xs text-gray-500">
                        {collaborator.userId === sessionId ? '（您）' : ''}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">可用变量</h2>
              <div className="space-y-2">
                {template.fields.map((field) => (
                  <div key={field.id} className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                    <code className="text-xs bg-gray-200 px-2 py-1 rounded text-gray-700">
                      {'{'}{field.name}{'}'}
                    </code>
                    <span className="text-sm text-gray-600">{field.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showShareModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-8 w-full max-w-md mx-4">
            <h3 className="text-xl font-bold text-gray-800 mb-4">分享模板</h3>
            <p className="text-gray-600 mb-4">
              使用以下分享码或链接分享给协作者：
            </p>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">分享码</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={shareCode}
                  readOnly
                  className="flex-1 px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 font-mono"
                />
                <button
                  onClick={() => navigator.clipboard.writeText(shareCode)}
                  className="px-4 py-3 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors"
                >
                  复制
                </button>
              </div>
            </div>
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">分享链接</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={`${window.location.origin}/share/${shareCode}`}
                  readOnly
                  className="flex-1 px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 font-mono text-sm"
                />
                <button
                  onClick={() => navigator.clipboard.writeText(`${window.location.origin}/share/${shareCode}`)}
                  className="px-4 py-3 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors"
                >
                  复制
                </button>
              </div>
            </div>
            <button
              onClick={() => setShowShareModal(false)}
              className="w-full px-6 py-3 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors font-medium"
            >
              关闭
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
