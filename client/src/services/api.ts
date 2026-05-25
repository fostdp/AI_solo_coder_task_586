import type { Template, ContractRecord, TemplateShare, CollaborationSession, ContractReminder } from '../types';

const API_BASE = 'http://localhost:3001/api';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

async function request<T>(url: string, options?: RequestInit): Promise<ApiResponse<T>> {
  try {
    const response = await fetch(`${API_BASE}${url}`, {
      headers: {
        'Content-Type': 'application/json',
      },
      ...options,
    });
    return await response.json();
  } catch (error) {
    return { success: false, error: '网络请求失败' };
  }
}

export const templateApi = {
  getAll: () => request<Template[]>('/templates'),
  getById: (id: string) => request<Template>(`/templates/${id}`),
  create: (data: Partial<Template>) =>
    request<Template>('/templates', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: Partial<Template>) =>
    request<Template>(`/templates/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  delete: (id: string) => request<void>(`/templates/${id}`, { method: 'DELETE' }),
  getShares: (id: string) => request<TemplateShare[]>(`/templates/${id}/share`),
  createShare: (id: string, data: { permissions?: string; expiresAt?: string; collaborators?: string[] }) =>
    request<TemplateShare>(`/templates/${id}/share`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

export const recordApi = {
  getAll: () => request<ContractRecord[]>('/records'),
  getById: (id: string) => request<ContractRecord>(`/records/${id}`),
  create: (data: Omit<ContractRecord, 'id' | 'createdAt' | 'updatedAt'>) =>
    request<ContractRecord>('/records', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: Partial<ContractRecord>) =>
    request<ContractRecord>(`/records/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  delete: (id: string) => request<void>(`/records/${id}`, { method: 'DELETE' }),
  saveSignature: (id: string, party: 'A' | 'B', signatureData: string) =>
    request<ContractRecord>(`/records/${id}/signature`, {
      method: 'POST',
      body: JSON.stringify({ party, signatureData }),
    }),
  renew: (id: string, data: { newExpiryDate: string; fieldValues?: Record<string, string> }) =>
    request<ContractRecord>(`/records/${id}/renew`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  createReminder: (id: string, data: { reminderDate: string; message?: string }) =>
    request<ContractReminder>(`/records/${id}/reminder`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

export const shareApi = {
  getByCode: (code: string) => request<{ share: TemplateShare; template: Template }>(`/share/${code}`),
};

export const collaborationApi = {
  join: (templateId: string, userName: string) =>
    request<{ sessionId: string; collaborators: CollaborationSession[] }>(`/collaboration/${templateId}/join`, {
      method: 'POST',
      body: JSON.stringify({ userName }),
    }),
  save: (templateId: string, data: Partial<Template>) =>
    request<Template>(`/collaboration/${templateId}/save`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  leave: (templateId: string, sessionId: string) =>
    request<void>(`/collaboration/${templateId}/leave`, {
      method: 'POST',
      body: JSON.stringify({ sessionId }),
    }),
};

export const reminderApi = {
  getUpcoming: (days?: number) =>
    request<ContractRecord[]>(`/reminders/upcoming${days ? `?days=${days}` : ''}`),
};
