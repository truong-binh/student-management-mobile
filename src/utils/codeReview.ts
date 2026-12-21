import type { AIErrorItem, SubmissionFile } from '../types/models';
import { fileNameFromUrl, getExtension } from './file';

export type ReviewSeverity = 'error' | 'warning' | 'suggestion';

/** Đuôi file hiển thị được dạng mã nguồn (khớp danh sách định dạng nộp bài của backend). */
const CODE_EXTENSIONS = new Set([
  'js',
  'jsx',
  'ts',
  'tsx',
  'py',
  'java',
  'c',
  'h',
  'cpp',
  'hpp',
  'cc',
  'cs',
  'go',
  'rb',
  'php',
  'kt',
  'swift',
  'rs',
  'sql',
  'html',
  'css',
  'scss',
  'json',
  'xml',
  'yml',
  'yaml',
  'md',
  'txt',
  'sh',
]);

/**
 * Phân loại mức độ như bản Web (components/AICodeReview): AI không trả trường mức độ,
 * nên suy ra từ nội dung nhận xét.
 */
export function reviewSeverity(item: AIErrorItem & { type?: string }): ReviewSeverity {
  const text = `${item.issue ?? ''} ${item.type ?? ''}`.toLowerCase();
  if (text.includes('warning') || text.includes('cảnh báo') || text.includes('nên')) {
    return 'warning';
  }
  if (text.includes('suggestion') || text.includes('gợi ý') || text.includes('tối ưu')) {
    return 'suggestion';
  }
  return 'error';
}

/** Số dòng của một lỗi; backend có thể trả số hoặc chuỗi ("12"). 0 = không gắn với dòng nào. */
export function reviewLine(item: AIErrorItem): number {
  const n = parseInt(String(item.line ?? ''), 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** Gom nhận xét theo dòng; nhận xét không có dòng hợp lệ (0 hoặc vượt số dòng) đưa vào `general`. */
export function groupReviewByLine(items: AIErrorItem[], lineCount: number) {
  const byLine = new Map<number, AIErrorItem[]>();
  const general: AIErrorItem[] = [];
  for (const item of items) {
    const line = reviewLine(item);
    if (line < 1 || line > lineCount) {
      general.push(item);
      continue;
    }
    byLine.set(line, [...(byLine.get(line) ?? []), item]);
  }
  return { byLine, general };
}

/** Tệp đọc được dạng văn bản / mã nguồn (theo đuôi file). */
export function isCodeFile(name: string): boolean {
  return CODE_EXTENSIONS.has(getExtension(name));
}

/** File mã nguồn đầu tiên trong bài nộp (bỏ qua PDF/Word/ảnh…). */
export function pickCodeFile(
  files?: SubmissionFile[],
  fileUrl?: string,
  fileName?: string,
): { url: string; name: string } | null {
  const list: SubmissionFile[] = files && files.length ? files : fileUrl ? [{ fileUrl, fileName }] : [];
  for (const file of list) {
    const name = file.fileName || fileNameFromUrl(file.fileUrl);
    if (file.fileUrl && isCodeFile(name)) {
      return { url: file.fileUrl, name };
    }
  }
  return null;
}

/** Tên ngôn ngữ hay đứng sau dấu ``` trong câu trả lời của AI. */
const FENCE_LANGS = new Set([
  'js', 'javascript', 'jsx', 'ts', 'typescript', 'tsx', 'py', 'python', 'java', 'c', 'cpp', 'c++', 'cs', 'csharp',
  'json', 'bash', 'sh', 'shell', 'html', 'css', 'sql', 'md', 'markdown', 'text', 'txt',
]);

/**
 * Làm sạch gợi ý sửa code của AI trước khi hiển thị. Backend xoá mọi dấu ``` khi bóc JSON nên gợi ý
 * còn sót một dòng chỉ có tên ngôn ngữ (VD "ví dụ:" rồi dòng "js" rồi code); bỏ dòng đó và dấu ``` còn lại.
 */
export function cleanSuggestion(text: string): string {
  return text
    .split('\n')
    .filter(line => {
      const t = line.trim();
      return !t.startsWith('```') && !FENCE_LANGS.has(t.toLowerCase());
    })
    .join('\n')
    .trim();
}
