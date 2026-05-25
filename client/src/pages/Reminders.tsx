import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ContractRecord } from '../types';
import { reminderApi, recordApi } from '../services/api';

export default function Reminders() {
  const navigate = useNavigate();
  const [expiringContracts, setExpiringContracts] = useState<ContractRecord[]>([]);
  const [allContracts, setAllContracts] = useState<ContractRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);
  const [showReminderModal, setShowReminderModal] = useState(false);
  const [selectedContract, setSelectedContract] = useState<ContractRecord | null>(null);
  const [reminderDate, setReminderDate] = useState('');
  const [reminderMessage, setReminderMessage] = useState('');

  useEffect(() => {
    loadData();
  }, [days]);

  async function loadData() {
    setLoading(true);
    const [expiringResponse, allResponse] = await Promise.all([
      reminderApi.getUpcoming(days),
      recordApi.getAll(),
    ]);

    if (expiringResponse.success && expiringResponse.data) {
      setExpiringContracts(expiringResponse.data);
    }
    if (allResponse.success && allResponse.data) {
      setAllContracts(allResponse.data);
    }
    setLoading(false);
  }

  async function handleRenew(contract: ContractRecord) {
    if (!window.confirm('确定要为此合同创建续约合同吗？')) return;

    const response = await recordApi.renew(contract.id, {
      newExpiryDate: '',
      fieldValues: {},
    });

    if (response.success && response.data) {
      alert('续约合同创建成功！');
      navigate(`/form/${contract.templateId}`);
    }
  }

  async function handleCreateReminder() {
    if (!selectedContract || !reminderDate) return;

    const response = await recordApi.createReminder(selectedContract.id, {
      reminderDate,
      message: reminderMessage,
    });

    if (response.success) {
      alert('提醒创建成功！');
      setShowReminderModal(false);
      setReminderDate('');
      setReminderMessage('');
    }
  }

  function getDaysRemaining(contract: ContractRecord) {
    if (!contract.expiryDate) return null;
    const expiry = new Date(contract.expiryDate);
    const today = new Date();
    const diff = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  }

  function getStatusBadge(daysRemaining: number | null) {
    if (daysRemaining === null) return null;
    if (daysRemaining <= 0) {
      return <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium">已过期</span>;
    }
    if (daysRemaining <= 7) {
      return <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium">即将过期 ({daysRemaining}天)</span>;
    }
    if (daysRemaining <= 30) {
      return <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-sm font-medium">{daysRemaining}天后到期</span>;
    }
    return <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">{daysRemaining}天后到期</span>;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-xl text-gray-500">加载中...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">合同到期提醒</h1>
          <p className="text-gray-600">管理即将到期的合同，及时进行续约操作</p>
        </div>

        <div className="grid grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-2xl shadow-sm p-6">
            <div className="text-4xl font-bold text-red-600 mb-2">
              {expiringContracts.filter((c) => getDaysRemaining(c) !== null && getDaysRemaining(c)! <= 0).length}
            </div>
            <p className="text-gray-600">已过期合同</p>
          </div>
          <div className="bg-white rounded-2xl shadow-sm p-6">
            <div className="text-4xl font-bold text-orange-600 mb-2">
              {expiringContracts.filter((c) => getDaysRemaining(c) !== null && getDaysRemaining(c)! > 0 && getDaysRemaining(c)! <= 7).length}
            </div>
            <p className="text-gray-600">7天内到期</p>
          </div>
          <div className="bg-white rounded-2xl shadow-sm p-6">
            <div className="text-4xl font-bold text-yellow-600 mb-2">
              {expiringContracts.filter((c) => getDaysRemaining(c) !== null && getDaysRemaining(c)! > 7 && getDaysRemaining(c)! <= 30).length}
            </div>
            <p className="text-gray-600">30天内到期</p>
          </div>
          <div className="bg-white rounded-2xl shadow-sm p-6">
            <div className="text-4xl font-bold text-green-600 mb-2">
              {allContracts.filter((c) => c.isRenewed).length}
            </div>
            <p className="text-gray-600">已续约合同</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-800">即将到期的合同</h2>
            <div className="flex items-center gap-3">
              <label className="text-sm text-gray-600">显示未来</label>
              <select
                value={days}
                onChange={(e) => setDays(parseInt(e.target.value))}
                className="px-4 py-2 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
              >
                <option value={7}>7</option>
                <option value={30}>30</option>
                <option value={60}>60</option>
                <option value={90}>90</option>
                <option value={180}>180</option>
              </select>
              <span className="text-sm text-gray-600">天内到期的合同</span>
            </div>
          </div>

          {expiringContracts.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🎉</div>
              <p className="text-gray-500">没有即将到期的合同</p>
            </div>
          ) : (
            <div className="space-y-4">
              {expiringContracts.map((contract) => {
                const daysRemaining = getDaysRemaining(contract);
                return (
                  <div key={contract.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
                        <span className="text-2xl">📄</span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-800">{contract.templateName}</h3>
                        <p className="text-sm text-gray-500">
                          创建于 {new Date(contract.createdAt).toLocaleDateString('zh-CN')}
                          {contract.expiryDate && ` · 到期日 ${new Date(contract.expiryDate).toLocaleDateString('zh-CN')}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {getStatusBadge(daysRemaining)}
                      <button
                        onClick={() => {
                          setSelectedContract(contract);
                          setShowReminderModal(true);
                        }}
                        className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors text-sm font-medium"
                      >
                        设置提醒
                      </button>
                      <button
                        onClick={() => handleRenew(contract)}
                        className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors text-sm font-medium"
                      >
                        续约合同
                      </button>
                      <button
                        onClick={() => navigate(`/preview/${contract.id}`)}
                        className="px-4 py-2 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-100 transition-colors text-sm font-medium"
                      >
                        查看详情
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-6">所有合同</h2>
          <div className="space-y-4">
            {allContracts.map((contract) => {
              const daysRemaining = getDaysRemaining(contract);
              return (
                <div key={contract.id} className="flex items-center justify-between p-4 border border-gray-100 rounded-xl hover:border-gray-200 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center">
                      <span className="text-2xl">📄</span>
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-800">{contract.templateName}</h3>
                      <p className="text-sm text-gray-500">
                        创建于 {new Date(contract.createdAt).toLocaleDateString('zh-CN')}
                        {contract.expiryDate && ` · 到期日 ${new Date(contract.expiryDate).toLocaleDateString('zh-CN')}`}
                        {contract.isRenewed && ' · 已续约'}
                      </p>
                    </div>
                    {contract.parentRecordId && (
                      <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                        续约合同
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    {getStatusBadge(daysRemaining)}
                    <button
                      onClick={() => navigate(`/preview/${contract.id}`)}
                      className="px-4 py-2 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-100 transition-colors text-sm font-medium"
                    >
                      查看详情
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {showReminderModal && selectedContract && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-8 w-full max-w-md mx-4">
            <h3 className="text-xl font-bold text-gray-800 mb-4">设置合同提醒</h3>
            <p className="text-gray-600 mb-6">
              为 <span className="font-medium">{selectedContract.templateName}</span> 设置提醒
            </p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">提醒日期</label>
                <input
                  type="date"
                  value={reminderDate}
                  onChange={(e) => setReminderDate(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">提醒信息（可选）</label>
                <textarea
                  value={reminderMessage}
                  onChange={(e) => setReminderMessage(e.target.value)}
                  placeholder="例如：记得联系客户续约"
                  rows={3}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all resize-none"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowReminderModal(false);
                  setReminderDate('');
                  setReminderMessage('');
                }}
                className="flex-1 px-6 py-3 border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors font-medium"
              >
                取消
              </button>
              <button
                onClick={handleCreateReminder}
                disabled={!reminderDate}
                className="flex-1 px-6 py-3 bg-primary text-white rounded-xl hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
              >
                创建提醒
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
