import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import FormPage from './FormPage';

const mockGetById = vi.fn();
const mockCreate = vi.fn();

vi.mock('../services/api', () => ({
  templateApi: {
    getById: (id: string) => mockGetById(id),
  },
  recordApi: {
    create: (data: any) => mockCreate(data),
  },
}));

const mockTemplate = {
  id: 'rental',
  name: '房屋租赁合同',
  description: '适用于住宅、商铺等房屋租赁场景',
  fields: [
    { id: '1', name: 'partyA_name', label: '甲方姓名', type: 'text', step: 1, required: true, placeholder: '请输入甲方姓名' },
    { id: '2', name: 'partyB_name', label: '乙方姓名', type: 'text', step: 2, required: true, placeholder: '请输入乙方姓名' },
  ],
  contentTemplate: '# 合同\n甲方：{{partyA_name}}\n乙方：{{partyB_name}}',
  createdAt: '2024-01-01',
};

const renderWithRouter = (templateId: string) => {
  return render(
    <MemoryRouter initialEntries={[`/form/${templateId}`]}>
      <Routes>
        <Route path="/form/:templateId" element={<FormPage />} />
      </Routes>
    </MemoryRouter>
  );
};

describe('FormPage - 表单校验', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetById.mockResolvedValue({
      success: true,
      data: mockTemplate,
    });
    mockCreate.mockResolvedValue({
      success: true,
      data: { id: 'new-record' },
    });
  });

  describe('必填字段拦截', () => {
    it('第一步时下一步按钮在字段为空时应禁用', { timeout: 15000 }, async () => {
      renderWithRouter('rental');

      await waitFor(() => {
        expect(screen.getAllByText('房屋租赁合同').length).toBeGreaterThan(0);
      });

      const nextButton = screen.getByText('下一步');
      expect(nextButton).toBeDisabled();
    });

    it('填写必填字段后按钮应启用', { timeout: 15000 }, async () => {
      renderWithRouter('rental');

      await waitFor(() => {
        expect(screen.getAllByText('房屋租赁合同').length).toBeGreaterThan(0);
      });

      const input = screen.getByPlaceholderText(/请输入甲方姓名/);
      fireEvent.change(input, { target: { value: '张三' } });

      const nextButton = screen.getByText('下一步');
      expect(nextButton).not.toBeDisabled();
    });
  });

  describe('表单交互', () => {
    it('第一步时上一步按钮应禁用', { timeout: 15000 }, async () => {
      renderWithRouter('rental');

      await waitFor(() => {
        expect(screen.getAllByText('房屋租赁合同').length).toBeGreaterThan(0);
      });

      const prevButton = screen.getByText('上一步');
      expect(prevButton).toBeDisabled();
    });

    it('可以在步骤之间导航', { timeout: 20000 }, async () => {
      renderWithRouter('rental');

      await waitFor(() => {
        expect(screen.getAllByText('房屋租赁合同').length).toBeGreaterThan(0);
      });

      expect(screen.getByText(/甲方姓名/)).toBeInTheDocument();

      const partyAInput = screen.getByPlaceholderText(/请输入甲方姓名/);
      fireEvent.change(partyAInput, { target: { value: '张三' } });

      const nextButton = screen.getByText('下一步');
      fireEvent.click(nextButton);

      await waitFor(() => {
        expect(screen.getByText(/乙方姓名/)).toBeInTheDocument();
      });

      const prevButton = screen.getByText('上一步');
      fireEvent.click(prevButton);

      await waitFor(() => {
        expect(screen.getByText(/甲方姓名/)).toBeInTheDocument();
      });
    });
  });
});
