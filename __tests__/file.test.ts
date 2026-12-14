import { decodeFileName, fileNameFromUrl, FILE_RULES, getExtension, sanitizeFileName, validateFiles } from '../src/utils/file';

// UTF-8 bytes đọc như Latin-1 (cách multer làm hỏng tên file tiếng Việt)
const latin1 = (text: string) => encodeURIComponent(text).replace(/%([0-9A-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));

describe('tên file', () => {
  it('getExtension', () => {
    expect(getExtension('Bai Tap.DOCX')).toBe('docx');
    expect(getExtension('https://x/y/file.pdf?v=1')).toBe('pdf');
    expect(getExtension('README')).toBe('');
  });

  it('sửa tên tiếng Việt bị multer đọc thành Latin-1', () => {
    const original = 'Đề cương học phần.pdf';
    expect(decodeFileName(latin1(original))).toBe(original);
  });

  it('giải mã URL-encoded và giữ nguyên tên hợp lệ', () => {
    expect(decodeFileName('B%C3%A1o%20c%C3%A1o.docx')).toBe('Báo cáo.docx');
    expect(decodeFileName('bai-lam.py')).toBe('bai-lam.py');
    expect(decodeFileName('100%.txt')).toBe('100%.txt');
  });

  it('bỏ tiền tố thời gian của Cloudinary', () => {
    expect(fileNameFromUrl('https://res.cloudinary.com/x/raw/upload/v1/folder/1712345678901_bai_tap.pdf')).toBe('bai_tap.pdf');
  });

  it('sanitizeFileName bỏ ký tự cấm', () => {
    expect(sanitizeFileName('a/b:c*?.xlsx')).toBe('a b c .xlsx');
  });
});

describe('validateFiles (giới hạn của backend/Web)', () => {
  const f = (name: string, mb = 1) => ({ uri: 'file:///x', name, type: 'application/octet-stream', size: mb * 1024 * 1024 });

  it('chấp nhận định dạng hợp lệ', () => {
    expect(validateFiles([f('main.cpp'), f('report.pdf')], FILE_RULES.submission)).toBeNull();
  });
  it('từ chối zip (backend không nhận)', () => {
    expect(validateFiles([f('code.zip')], FILE_RULES.submission)).toMatch(/zip/i);
  });
  it('từ chối file > 5MB khi nộp bài', () => {
    expect(validateFiles([f('big.pdf', 6)], FILE_RULES.submission)).toMatch(/5MB/);
  });
  it('tối đa 10 file', () => {
    const many = Array.from({ length: 11 }, (_, i) => f(`f${i}.txt`));
    expect(validateFiles(many, FILE_RULES.submission)).toMatch(/10/);
  });
  it('Excel cho import', () => {
    expect(validateFiles([f('ds.xlsx')], FILE_RULES.studentExcel)).toBeNull();
    expect(validateFiles([f('ds.pdf')], FILE_RULES.studentExcel)).not.toBeNull();
  });
});
