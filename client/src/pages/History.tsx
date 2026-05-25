import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ContractRecord } from '../types';
import { recordApi } from '../services/api';

export default function History() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<ContractRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  useEffect(() => {
    loadRecords();
  }, []);

  async function loadRecords() {
    const response = await recordApi.getAll();
    if (response.success && response.data) {
      setRecords(response.data.sort((a, b) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ));
    }
    setLoading(false);
  }

  async function handleDelete(id: string) {
    const response = await recordApi.delete(id);
    if (response.success) {
      setRecords(prev => prev.filter(r => r.id !== id));
    }
    setDeleteConfirm(null);
  }

  function formatDate(dateStr: string) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  const filteredRecords = records.filter(r =>
    r.templateName.includes(searchTerm)
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-xl text-gray-500">加载中...</div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-primary font-serif mb-8 text-center">
        历史记录
      </h1>

      <div className="mb-6">
        <input
          type="text"
          placeholder="搜索合同..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="w-full max-w-md px-5 py-3 rounded-xl border border-gray-200 focus:border-secondary focus:ring-2 focus:ring-secondary/20 outline-none transition-all"
        />
      </div>

      {filteredRecords.length === 0 ? (
        <div className="text-center py-16">
          <span className="text-6xl mb-4 block">📭</span>
          <p className="text-gray-500 text-lg mb-4">暂无合同记录</p>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-3 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors"
          >
            创建第一个合同
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRecords.map(record => (
            <div
              key={record.id}
              className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100 hover:shadow-xl transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-primary font-serif mb-2">
                    {record.templateName}
                  </h3>
                  <p className="text-gray-500 text-sm mb-4">
                    创建时间：{formatDate(record.createdAt)}
                  </p>
                  
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(record.fieldValues)
                      .filter(([_, v]) => v && v.length < 20)
                      .slice(0, 4)
                      .map(([k, v]) => (
                        <span
                          key={k}
                          className="inline-block px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-sm"
                        >
                          {v}
                        </span>
                      ))}
                  </div>
                </div>

                <div className="flex gap-2 ml-4">
                  <button
                    onClick={() => navigate(`/preview/${record.id}`)}
                    className="px-4 py-2 rounded-lg bg-primary text-white text-sm hover:bg-primary/90 transition-colors"
                  >
                    查看
                  </button>
                  
                  {deleteConfirm === record.id ? (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleDelete(record.id)}
                        className="px-4 py-2 rounded-lg bg-red-500 text-white text-sm hover:bg-red-600 transition-colors"
                      >
                        确认
                      </button>
                      <button
                        onClick={() => setDeleteConfirm(null)}
                        className="px-4 py-2 rounded-lg border border-gray-200 text-gray-600 text-sm hover:bg-gray-50 transition-colors"
                      >
                        取消
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setDeleteConfirm(record.id)}
                      className="px-4 py-2 rounded-lg border border-red-200 text-red-500 text-sm hover:bg-red-50 transition-colors"
                    >
                      删除
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
