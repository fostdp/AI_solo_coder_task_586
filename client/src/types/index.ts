export interface TemplateField {
  id: string;
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'date' | 'number' | 'select';
  step: number;
  required: boolean;
  placeholder?: string;
  options?: string[];
  defaultValue?: string;
}

export interface Template {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  fields: TemplateField[];
  contentTemplate: string;
  isShared?: boolean;
  shareCode?: string;
  shareExpiresAt?: string;
  createdBy?: string;
  createdAt: string;
}

export interface ContractRecord {
  id: string;
  templateId: string;
  templateName: string;
  fieldValues: Record<string, string>;
  generatedContent: string;
  signatureA?: string;
  signatureB?: string;
  signatureDate?: string;
  expiryDate?: string;
  reminderSent?: number;
  isRenewed?: number;
  parentRecordId?: string;
  daysRemaining?: number;
  createdAt: string;
  updatedAt: string;
}

export interface TemplateShare {
  id: string;
  templateId: string;
  shareCode: string;
  shareUrl: string;
  createdBy?: string;
  collaborators: string[];
  permissions: 'view' | 'edit';
  expiresAt?: string;
  createdAt: string;
}

export interface CollaborationSession {
  id: string;
  templateId: string;
  userId: string;
  userName: string;
  isActive: boolean;
  lastActivity: string;
  createdAt: string;
}

export interface ContractReminder {
  id: string;
  recordId: string;
  reminderDate: string;
  reminderType: string;
  message?: string;
  isSent: number;
  sentAt?: string;
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
