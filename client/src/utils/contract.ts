function numberToChinese(num: number): string {
  const digits = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖'];
  const units = ['', '拾', '佰', '仟', '万', '拾', '佰', '仟', '亿'];
  
  if (num === 0) return '零圆整';
  
  let result = '';
  const str = Math.floor(num).toString();
  
  for (let i = 0; i < str.length; i++) {
    const digit = parseInt(str[i]);
    const unitIndex = str.length - 1 - i;
    
    if (digit !== 0) {
      result += digits[digit] + units[unitIndex];
    } else if (result && !result.endsWith('零') && !result.endsWith('万') && !result.endsWith('亿')) {
      result += '零';
    }
  }
  
  result = result.replace(/零+$/, '');
  result = result.replace(/零万/, '万');
  result = result.replace(/零亿/, '亿');
  
  return result + '圆整';
}

export function generateContractNo(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `HT-${year}${month}${day}-${random}`;
}

export function formatDate(dateStr?: string): string {
  if (!dateStr) {
    const date = new Date();
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
  }
  const date = new Date(dateStr);
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

export function renderTemplate(template: string, fieldValues: Record<string, string>): string {
  let result = template;
  
  result = result.replace(/{{contractNo}}/g, generateContractNo());
  result = result.replace(/{{signDate}}/g, formatDate());
  
  for (const [key, value] of Object.entries(fieldValues)) {
    const cnKey = `${key}_cn`;
    if (key.includes('rent') || key.includes('fee') || key.includes('deposit')) {
      const numValue = parseFloat(value) || 0;
      result = result.replace(new RegExp(`{{${cnKey}}}`, 'g'), numberToChinese(numValue));
    }
    result = result.replace(new RegExp(`{{${key}}}`, 'g'), value || '____________');
  }
  
  result = result.replace(/{{#(\w+)}}(.*?){{\/\1}}/gs, (match, key, content) => {
    return fieldValues[key] ? content : '';
  });
  
  result = result.replace(/{{\w+_cn}}/g, '');
  
  return result;
}

export function markdownToHtml(markdown: string): string {
  let html = markdown;
  
  html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\n\n/g, '</p><p>');
  html = html.replace(/\n/g, '<br>');
  
  return `<p>${html}</p>`;
}
