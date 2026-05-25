import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import type { ContractRecord } from '../types';
import { recordApi } from '../services/api';
import { markdownToHtml } from '../utils/contract';
import SignaturePad from '../components/SignaturePad';

export default function Preview() {
  const { recordId } = useParams<{ recordId: string }>();
  const navigate = useNavigate();
  const [record, setRecord] = useState<ContractRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [showSignaturePad, setShowSignaturePad] = useState<'A' | 'B' | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadRecord();
  }, [recordId]);

  async function loadRecord() {
    if (!recordId) return;
    const response = await recordApi.getById(recordId);
    if (response.success && response.data) {
      setRecord(response.data);
    }
    setLoading(false);
  }

  async function handleSaveSignature(signatureData: string) {
    if (!recordId || !showSignaturePad) return;
    
    const response = await recordApi.saveSignature(recordId, showSignaturePad, signatureData);
    if (response.success && response.data) {
      setRecord(response.data);
    }
    setShowSignaturePad(null);
  }

  async function exportToPDF() {
    if (!previewRef.current) return;
    
    setExporting(true);
    try {
      const element = previewRef.current;
      
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        width: element.offsetWidth,
        height: element.offsetHeight,
        windowWidth: element.scrollWidth,
        windowHeight: element.scrollHeight,
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const margin = 10;
      const contentWidth = pdfWidth - margin * 2;
      const contentHeight = pdfHeight - margin * 2;
      
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      const ratio = contentWidth / imgWidth;
      const totalHeight = imgHeight * ratio;
      
      let heightLeft = totalHeight;
      let position = 0;
      
      while (heightLeft > 0) {
        if (position > 0) {
          pdf.addPage();
        }
        
        const currentHeight = Math.min(heightLeft, contentHeight);
        
        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d')!;
        const sourceY = (totalHeight - heightLeft) / ratio;
        const sourceH = currentHeight / ratio;
        
        tempCanvas.width = imgWidth;
        tempCanvas.height = sourceH;
        
        const mainImg = new Image();
        mainImg.src = imgData;
        await new Promise<void>((resolve, reject) => {
          mainImg.onload = () => {
            tempCtx.drawImage(
              mainImg,
              0, sourceY,
              imgWidth, sourceH,
              0, 0,
              imgWidth, sourceH
            );
            resolve();
          };
          mainImg.onerror = reject;
        });
        
        const pageImgData = tempCanvas.toDataURL('image/png');
        
        pdf.addImage(
          pageImgData,
          'PNG',
          margin,
          margin,
          contentWidth,
          currentHeight
        );
        
        heightLeft -= currentHeight;
        position += currentHeight;
      }
      
      pdf.save(`${record?.templateName || 'contract'}.pdf`);
    } catch (error) {
      console.error('PDF export failed:', error);
    }
    setExporting(false);
  }

  function handlePrint() {
    window.print();
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-xl text-gray-500">加载中...</div>
      </div>
    );
  }

  if (!record) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <p className="text-xl text-gray-500 mb-4">记录不存在</p>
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
    <div className="min-h-screen bg-background">
      <div className="no-print bg-white shadow-sm py-6">
        <div className="max-w-6xl mx-auto px-4">
          <h1 className="text-2xl font-bold text-primary font-serif mb-6 text-center">
            合同预览
          </h1>
          
          <div className="flex flex-wrap justify-center gap-4">
            <button
              onClick={() => navigate('/history')}
              className="px-6 py-3 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 transition-all"
            >
              返回历史
            </button>
            <button
              onClick={() => navigate('/reminders')}
              className="px-6 py-3 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 transition-all"
            >
              到期提醒
            </button>
            <button
              onClick={handlePrint}
              className="px-6 py-3 rounded-xl bg-primary text-white hover:bg-primary/90 transition-all"
            >
              🖨️ 打印合同
            </button>
            <button
              onClick={exportToPDF}
              disabled={exporting}
              className="px-6 py-3 rounded-xl bg-secondary text-primary font-medium hover:bg-secondary/90 disabled:opacity-50 transition-all"
            >
              {exporting ? '导出中...' : '📄 导出PDF'}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        <div ref={previewRef} className="a4-paper mx-auto contract-preview">
          <div dangerouslySetInnerHTML={{ __html: markdownToHtml(record.generatedContent) }} />
          
          <div className="mt-8 pt-6 border-t-2 border-gray-200">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">合同签署</h3>
            <div className="grid grid-cols-2 gap-8">
              <div className="text-center">
                <p className="text-sm text-gray-600 mb-2">甲方签名</p>
                {record.signatureA ? (
                  <img src={record.signatureA} alt="甲方签名" className="h-20 mx-auto" />
                ) : (
                  <div className="h-20 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center">
                    <span className="text-gray-400">未签名</span>
                  </div>
                )}
                <button
                  onClick={() => setShowSignaturePad('A')}
                  className="mt-2 px-4 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
                >
                  {record.signatureA ? '重新签名' : '添加签名'}
                </button>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600 mb-2">乙方签名</p>
                {record.signatureB ? (
                  <img src={record.signatureB} alt="乙方签名" className="h-20 mx-auto" />
                ) : (
                  <div className="h-20 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center">
                    <span className="text-gray-400">未签名</span>
                  </div>
                )}
                <button
                  onClick={() => setShowSignaturePad('B')}
                  className="mt-2 px-4 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
                >
                  {record.signatureB ? '重新签名' : '添加签名'}
                </button>
              </div>
            </div>
            {record.signatureDate && (
              <p className="text-center text-sm text-gray-500 mt-4">
                签署日期：{new Date(record.signatureDate).toLocaleDateString('zh-CN')}
              </p>
            )}
          </div>
        </div>
      </div>

      {showSignaturePad && (
        <SignaturePad
          onSave={handleSaveSignature}
          onCancel={() => setShowSignaturePad(null)}
          existingSignature={showSignaturePad === 'A' ? record.signatureA : record.signatureB}
        />
      )}
    </div>
  );
}
