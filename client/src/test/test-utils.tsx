import React from 'react';
import { render } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { vi } from 'vitest';

export const mockTemplates = {
  rental: {
    id: 'rental',
    name: '房屋租赁合同',
    description: '适用于住宅、商铺等房屋租赁场景',
    icon: '🏠',
    category: '房产',
    fields: [
      { id: '1', name: 'partyA_name', label: '甲方姓名', type: 'text', step: 1, required: true },
      { id: '2', name: 'partyA_idcard', label: '甲方身份证', type: 'text', step: 1, required: true },
      { id: '3', name: 'partyB_name', label: '乙方姓名', type: 'text', step: 2, required: true },
      { id: '4', name: 'partyB_idcard', label: '乙方身份证', type: 'text', step: 2, required: true },
      { id: '5', name: 'house_address', label: '房屋地址', type: 'textarea', step: 3, required: true },
      { id: '6', name: 'monthly_rent', label: '月租金', type: 'number', step: 3, required: true },
    ],
    contentTemplate: '# 房屋租赁合同\n甲方：{{partyA_name}}\n乙方：{{partyB_name}}\n房屋地址：{{house_address}}',
    createdAt: '2024-01-01',
  },
  service: {
    id: 'service',
    name: '劳务合同',
    description: '适用于短期劳务场景',
    icon: '👔',
    category: '劳务',
    fields: [
      { id: '1', name: 'employer_name', label: '甲方名称', type: 'text', step: 1, required: true },
      { id: '2', name: 'employee_name', label: '乙方姓名', type: 'text', step: 1, required: true },
      { id: '3', name: 'service_content', label: '劳务内容', type: 'textarea', step: 2, required: true },
    ],
    contentTemplate: '# 劳务合同\n甲方：{{employer_name}}\n乙方：{{employee_name}}\n劳务内容：{{service_content}}',
    createdAt: '2024-01-01',
  },
};

export const mockRecord = {
  id: 'record-1',
  templateId: 'rental',
  templateName: '房屋租赁合同',
  fieldValues: {
    partyA_name: '张三',
    partyA_idcard: '110101199001011234',
    partyB_name: '李四',
    partyB_idcard: '110101199002025678',
    house_address: '北京市朝阳区测试小区1号楼1单元101室',
    monthly_rent: '3000',
  },
  generatedContent: `# 房屋租赁合同
**合同编号：** HT-20240101-00001
**签订日期：** 2024年1月1日

## 第一条 合同当事人
**甲方（出租方）：** 张三
**身份证号：** 110101199001011234

**乙方（承租方）：** 李四
**身份证号：** 110101199002025678

## 第二条 房屋基本情况
甲方将坐落于**北京市朝阳区测试小区1号楼1单元101室**的房屋出租给乙方使用。

## 第三条 租赁期限
租赁期限自2024年1月1日至2025年1月1日止。

## 第四条 租金及支付方式
该房屋月租金为人民币**3000**元（大写：叁仟圆整）。

## 第五条 其他约定
无

## 第六条 签字确认
甲方签字：_________________　　　　乙方签字：_________________

日期：_________________　　　　　　日期：_________________`,
  createdAt: '2024-01-01',
  updatedAt: '2024-01-01',
};

export function createMockApi() {
  return {
    getById: vi.fn().mockImplementation((id) => {
      const template = mockTemplates[id as keyof typeof mockTemplates];
      return Promise.resolve({ success: true, data: template });
    }),
    getAll: vi.fn().mockResolvedValue({ success: true, data: Object.values(mockTemplates) }),
    create: vi.fn().mockImplementation((data) =>
      Promise.resolve({ success: true, data: { ...data, id: 'new-record' } })
    ),
    getRecordById: vi.fn().mockResolvedValue({ success: true, data: mockRecord }),
    getAllRecords: vi.fn().mockResolvedValue({ success: true, data: [mockRecord] }),
    deleteRecord: vi.fn().mockResolvedValue({ success: true }),
  };
}

export function renderWithRouter(ui: React.ReactElement, { route = '/' } = {}) {
  window.history.pushState({}, 'Test page', route);
  return render(ui, { wrapper: BrowserRouter });
}

export function fillFormField(
  container: HTMLElement,
  labelText: string,
  value: string,
  isTextarea = false
) {
  const label = Array.from(container.querySelectorAll('label')).find(
    (el) => el.textContent?.includes(labelText)
  );
  if (!label) throw new Error(`Label not found: ${labelText}`);

  const input = isTextarea
    ? label.parentElement?.querySelector('textarea')
    : label.parentElement?.querySelector('input, select');

  if (!input) throw new Error(`Input not found for label: ${labelText}`);
  return input;
}
