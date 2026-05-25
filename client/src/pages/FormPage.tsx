import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Template } from '../types';
import { templateApi, recordApi } from '../services/api';
import { renderTemplate, markdownToHtml } from '../utils/contract';

const stepNames = ['基本信息', '甲方信息', '乙方信息', '合同详情', '补充条款'];

export default function FormPage() {
  const { templateId } = useParams<{ templateId: string }>();
  const navigate = useNavigate();
  const [template, setTemplate] = useState<Template | null>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (templateId && template?.id !== templateId) {
      const hasFilledValues = Object.values(fieldValues).some(v => v?.trim());
      if (hasFilledValues) {
        setFieldValues({});
        setCurrentStep(1);
      }
    }
    loadTemplate();
  }, [templateId]);

  async function loadTemplate() {
    if (!templateId) return;
    const response = await templateApi.getById(templateId);
    if (response.success && response.data) {
      setTemplate(response.data);
    }
    setLoading(false);
  }

  if (!template && !loading) {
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

  const totalSteps = template ? Math.max(...template.fields.map(f => f.step)) : 5;
  const currentFields = template?.fields.filter(f => f.step === currentStep) || [];
  const previewContent = template ? renderTemplate(template.contentTemplate, fieldValues) : '';

  function handleFieldChange(fieldName: string, value: string) {
    setFieldValues(prev => ({ ...prev, [fieldName]: value }));
  }

  const [showError, setShowError] = useState(false);

  function canProceed() {
    const stepRequiredFields = currentFields.filter(f => f.required);
    return stepRequiredFields.every(f => fieldValues[f.name]?.trim());
  }

  function canSave() {
    if (!template) return false;
    const allRequiredFields = template.fields.filter(f => f.required);
    return allRequiredFields.every(f => fieldValues[f.name]?.trim());
  }

  async function handleSave() {
    if (!template) return;
    
    if (!canSave()) {
      setShowError(true);
      const requiredFields = template.fields.filter(f => f.required);
      const firstEmptyStep = requiredFields.find(f => !fieldValues[f.name]?.trim())?.step || 1;
      setCurrentStep(firstEmptyStep);
      setTimeout(() => setShowError(false), 3000);
      return;
    }

    const response = await recordApi.create({
      templateId: template.id,
      templateName: template.name,
      fieldValues,
      generatedContent: previewContent,
    });

    if (response.success && response.data) {
      navigate(`/preview/${response.data.id}`);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-xl text-gray-500">加载中...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="no-print bg-white shadow-sm py-6">
        <div className="max-w-7xl mx-auto px-4">
          <h1 className="text-2xl font-bold text-primary font-serif mb-6 text-center">
            {template?.name}
          </h1>
          
          <div className="flex items-center justify-center space-x-2">
            {Array.from({ length: totalSteps }, (_, i) => i + 1).map(step => (
              <div key={step} className="flex items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-medium transition-all ${
                    step < currentStep
                      ? 'bg-secondary text-primary'
                      : step === currentStep
                      ? 'bg-primary text-white'
                      : 'bg-gray-200 text-gray-500'
                  }`}
                >
                  {step < currentStep ? '✓' : step}
                </div>
                {step < totalSteps && (
                  <div
                    className={`w-16 h-1 mx-2 rounded transition-all ${
                      step < currentStep ? 'bg-secondary' : 'bg-gray-200'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
          
          <p className="text-center text-gray-500 mt-3">
            第 {currentStep} 步：{stepNames[currentStep - 1] || `步骤 ${currentStep}`}
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-2xl shadow-lg p-8">
            {showError && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 flex items-center">
                <span className="mr-2">⚠️</span>
                <span>请完成所有必填字段后再生成合同</span>
              </div>
            )}
            <h2 className="text-xl font-bold text-primary mb-6 font-serif">
              {stepNames[currentStep - 1] || `步骤 ${currentStep}`}
            </h2>

            <div className="space-y-6">
              {currentFields.map(field => (
                <div key={field.id}>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {field.label}
                    {field.required && <span className="text-red-500 ml-1">*</span>}
                  </label>
                  
                  {field.type === 'textarea' ? (
                    <textarea
                      value={fieldValues[field.name] || ''}
                      onChange={e => handleFieldChange(field.name, e.target.value)}
                      placeholder={field.placeholder}
                      rows={4}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-secondary focus:ring-2 focus:ring-secondary/20 outline-none transition-all resize-none"
                    />
                  ) : field.type === 'select' ? (
                    <select
                      value={fieldValues[field.name] || ''}
                      onChange={e => handleFieldChange(field.name, e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-secondary focus:ring-2 focus:ring-secondary/20 outline-none transition-all"
                    >
                      <option value="">请选择</option>
                      {field.options?.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={field.type}
                      value={fieldValues[field.name] || ''}
                      onChange={e => handleFieldChange(field.name, e.target.value)}
                      placeholder={field.placeholder}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-secondary focus:ring-2 focus:ring-secondary/20 outline-none transition-all"
                    />
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-between mt-8 pt-6 border-t border-gray-100">
              <button
                onClick={() => setCurrentStep(prev => Math.max(1, prev - 1))}
                disabled={currentStep === 1}
                className="px-6 py-3 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                上一步
              </button>
              
              {currentStep < totalSteps ? (
                <button
                  onClick={() => setCurrentStep(prev => prev + 1)}
                  disabled={!canProceed()}
                  className="px-6 py-3 rounded-xl bg-primary text-white hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  下一步
                </button>
              ) : (
                <button
                  onClick={handleSave}
                  disabled={!canProceed()}
                  className="px-6 py-3 rounded-xl bg-secondary text-primary font-medium hover:bg-secondary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  生成合同
                </button>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-8">
            <h2 className="text-xl font-bold text-primary mb-6 font-serif text-center">
              实时预览
            </h2>
            <div className="a4-paper mx-auto contract-preview text-sm">
              <div dangerouslySetInnerHTML={{ __html: markdownToHtml(previewContent) }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
