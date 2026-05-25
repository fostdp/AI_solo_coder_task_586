import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import Preview from './Preview';
import { mockRecord } from '../test/test-utils';

const mockGetById = vi.fn();
const mockHtml2canvas = vi.fn();
const mockAddImage = vi.fn();
const mockAddPage = vi.fn();
const mockSave = vi.fn();

vi.mock('../services/api', () => ({
  recordApi: {
    getById: (id: string) => mockGetById(id),
  },
}));

vi.mock('html2canvas', () => ({
  __esModule: true,
  default: (el: any, opts: any) => mockHtml2canvas(el, opts),
}));

vi.mock('jspdf', () => {
  function MockJsPDF() {
    return {
      internal: {
        pageSize: {
          getWidth: () => 210,
          getHeight: () => 297,
        },
      },
      addImage: mockAddImage,
      addPage: mockAddPage,
      save: mockSave,
    };
  }
  return {
    __esModule: true,
    default: MockJsPDF,
  };
});

const originalCreateElement = document.createElement.bind(document);

const renderWithRouter = (recordId: string) => {
  return render(
    <MemoryRouter initialEntries={[`/preview/${recordId}`]}>
      <Routes>
        <Route path="/preview/:recordId" element={<Preview />} />
      </Routes>
    </MemoryRouter>
  );
};

describe('Preview - PDF导出完整性', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    mockGetById.mockResolvedValue({
      success: true,
      data: mockRecord,
    });

    class MockImage {
      src: string = '';
      onload: (() => void) | null = null;
      constructor() {
        setTimeout(() => {
          if (this.onload) this.onload();
        }, 0);
      }
    }
    (window as any).Image = MockImage;

    class MockCanvasRenderingContext2D {
      drawImage = vi.fn();
    }
    class MockCanvas {
      width = 0;
      height = 0;
      getContext() {
        return new MockCanvasRenderingContext2D();
      }
      toDataURL() {
        return 'data:image/png;base64,mock';
      }
    }
    (window as any).HTMLCanvasElement = MockCanvas;
    (document as any).createElement = ((tag: string) => {
      if (tag === 'canvas') {
        return new MockCanvas();
      }
      return originalCreateElement(tag);
    }) as any;
  });

  describe('分页内容连续性', () => {
    it('短内容合同应只生成单页PDF', { timeout: 15000 }, async () => {
      mockHtml2canvas.mockResolvedValue({
        toDataURL: () => 'data:image/png;base64,short',
        width: 800,
        height: 500,
      });

      renderWithRouter('record-1');

      await waitFor(() => {
        expect(screen.getByText('合同预览')).toBeInTheDocument();
      });

      const exportButton = screen.getByText(/导出PDF/);
      fireEvent.click(exportButton);

      await waitFor(() => {
        expect(mockHtml2canvas).toHaveBeenCalled();
        expect(mockAddPage).not.toHaveBeenCalled();
      }, { timeout: 5000 });
    });

    it('长内容合同应正确分页', { timeout: 15000 }, async () => {
      mockHtml2canvas.mockResolvedValue({
        toDataURL: () => 'data:image/png;base64,long',
        width: 800,
        height: 4000,
      });

      renderWithRouter('record-1');

      await waitFor(() => {
        expect(screen.getByText('合同预览')).toBeInTheDocument();
      });

      const exportButton = screen.getByText(/导出PDF/);
      fireEvent.click(exportButton);

      await waitFor(() => {
        expect(mockHtml2canvas).toHaveBeenCalled();
        expect(mockAddPage).toHaveBeenCalled();
      }, { timeout: 5000 });
    });
  });

  describe('PDF导出功能', () => {
    it('点击导出按钮应触发PDF生成', { timeout: 15000 }, async () => {
      mockHtml2canvas.mockResolvedValue({
        toDataURL: () => 'data:image/png;base64,test',
        width: 800,
        height: 500,
      });

      renderWithRouter('record-1');

      await waitFor(() => {
        expect(screen.getByText('合同预览')).toBeInTheDocument();
      });

      const exportButton = screen.getByText(/导出PDF/);
      fireEvent.click(exportButton);

      await waitFor(() => {
        expect(mockHtml2canvas).toHaveBeenCalled();
      }, { timeout: 5000 });
    });

    it('导出完成后应调用保存方法', { timeout: 15000 }, async () => {
      mockHtml2canvas.mockResolvedValue({
        toDataURL: () => 'data:image/png;base64,test',
        width: 800,
        height: 500,
      });

      renderWithRouter('record-1');

      await waitFor(() => {
        expect(screen.getByText('合同预览')).toBeInTheDocument();
      });

      const exportButton = screen.getByText(/导出PDF/);
      fireEvent.click(exportButton);

      await waitFor(() => {
        expect(mockSave).toHaveBeenCalled();
      }, { timeout: 5000 });
    });
  });

  describe('合同内容渲染', () => {
    it('应正确渲染合同预览标题', { timeout: 15000 }, async () => {
      renderWithRouter('record-1');

      await waitFor(() => {
        expect(screen.getByText('合同预览')).toBeInTheDocument();
      });
    });

    it('应正确渲染合同详情内容', { timeout: 15000 }, async () => {
      renderWithRouter('record-1');

      await waitFor(() => {
        expect(screen.getByText(/北京市朝阳区测试小区/)).toBeInTheDocument();
      });
    });
  });
});
