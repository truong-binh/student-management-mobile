/* eslint-disable no-bitwise -- giải mã UTF-8 từ chuỗi Latin-1 */
import type { Tone } from '../theme';
import type { PickedFile } from '../types/models';

/** Đuôi file backend chấp nhận khi upload lên Cloudinary (upload.middleware.js). */
export const UPLOAD_ALLOWED_EXTENSIONS = [
  'pdf',
  'doc',
  'docx',
  'txt',
  'md',
  'json',
  'js',
  'ts',
  'tsx',
  'java',
  'c',
  'cpp',
  'py',
] as const;

export const EXCEL_EXTENSIONS = ['xlsx', 'xls'] as const;

export const MB = 1024 * 1024;

export function getExtension(name: string | undefined | null): string {
  if (!name) {
    return '';
  }
  const clean = name.split('?')[0].split('#')[0];
  const dot = clean.lastIndexOf('.');
  return dot >= 0 ? clean.slice(dot + 1).toLowerCase() : '';
}

/** Có ký tự Latin-1 đặc trưng của chuỗi UTF-8 bị đọc sai (VD "Ä\u0090á»\u0081"). */
function isLikelyMojibake(value: string) {
  return /[Â-ï][\u0080-¿]/.test(value);
}

/** Giải mã chuỗi UTF-8 đã bị đọc như Latin-1 (multer/busboy làm hỏng tên file tiếng Việt). */
function latin1ToUtf8(value: string): string | null {
  let out = '';
  let i = 0;
  while (i < value.length) {
    const c = value.charCodeAt(i);
    if (c > 0xff) {
      return null;
    }
    if (c < 0x80) {
      out += value[i];
      i += 1;
      continue;
    }
    const needed = c >= 0xf0 ? 3 : c >= 0xe0 ? 2 : c >= 0xc0 ? 1 : -1;
    if (needed < 0 || i + needed >= value.length) {
      return null;
    }
    let code = c & (needed === 3 ? 0x07 : needed === 2 ? 0x0f : 0x1f);
    for (let k = 1; k <= needed; k++) {
      const next = value.charCodeAt(i + k);
      if (Number.isNaN(next) || (next & 0xc0) !== 0x80) {
        return null;
      }
      code = (code << 6) | (next & 0x3f);
    }
    out += String.fromCodePoint(code);
    i += needed + 1;
  }
  return out;
}

export function decodeFileName(value: string | undefined | null): string {
  if (!value) {
    return '';
  }
  let text = value.trim();
  try {
    text = decodeURIComponent(text);
  } catch {
    // giữ nguyên nếu không phải chuỗi URL-encoded
  }
  if (!isLikelyMojibake(text)) {
    return text;
  }
  return latin1ToUtf8(text) ?? text;
}

export function fileNameFromUrl(url: string | undefined | null): string {
  if (!url) {
    return '';
  }
  const last = url.split('?')[0].split('/').pop() ?? '';
  // Cloudinary public_id dạng "1712345678901_ten_file.pdf" → bỏ tiền tố thời gian
  return decodeFileName(last.replace(/^\d{10,}_/, ''));
}

export function fileTone(nameOrExt: string): { tone: Tone; label: string } {
  const ext = nameOrExt.includes('.') ? getExtension(nameOrExt) : nameOrExt.toLowerCase();
  if (ext === 'pdf') {
    return { tone: 'danger', label: 'PDF' };
  }
  if (ext === 'doc' || ext === 'docx') {
    return { tone: 'primary', label: ext.toUpperCase() };
  }
  if (['xls', 'xlsx', 'csv'].includes(ext)) {
    return { tone: 'success', label: ext.toUpperCase() };
  }
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
    return { tone: 'warning', label: ext.toUpperCase() };
  }
  if (['ppt', 'pptx', 'cpp', 'c', 'js', 'ts', 'tsx', 'py', 'java', 'html', 'css', 'txt', 'md', 'json'].includes(ext)) {
    return { tone: 'purple', label: ext.toUpperCase() };
  }
  return { tone: 'neutral', label: ext ? ext.toUpperCase() : 'FILE' };
}

export function formatBytes(size: number | null | undefined) {
  if (!size || size <= 0) {
    return '';
  }
  if (size < 1024) {
    return `${size} B`;
  }
  if (size < MB) {
    return `${(size / 1024).toFixed(0)} KB`;
  }
  return `${(size / MB).toFixed(1)} MB`;
}

export interface FileRule {
  extensions: readonly string[];
  maxSizeMb: number;
  maxCount?: number;
}

export const FILE_RULES = {
  /** Nộp bài: Web giới hạn 5MB/file, tối đa 10 file; backend chỉ nhận các đuôi trong UPLOAD_ALLOWED_EXTENSIONS. */
  submission: { extensions: UPLOAD_ALLOWED_EXTENSIONS, maxSizeMb: 5, maxCount: 10 },
  /** Tài liệu lớp: tối đa 10 file / lần (multer array 10), 50MB theo backend. */
  material: { extensions: UPLOAD_ALLOWED_EXTENSIONS, maxSizeMb: 50, maxCount: 10 },
  /** File đề bài: 1 file. */
  assignment: { extensions: UPLOAD_ALLOWED_EXTENSIONS, maxSizeMb: 25, maxCount: 1 },
  syllabus: { extensions: UPLOAD_ALLOWED_EXTENSIONS, maxSizeMb: 50, maxCount: 1 },
  /** Import SV: 5MB; import điểm danh: 10MB. */
  studentExcel: { extensions: EXCEL_EXTENSIONS, maxSizeMb: 5, maxCount: 1 },
  attendanceExcel: { extensions: EXCEL_EXTENSIONS, maxSizeMb: 10, maxCount: 1 },
} satisfies Record<string, FileRule>;

/** Kiểm tra danh sách file theo quy tắc, trả về thông báo lỗi đầu tiên (hoặc null). */
export function validateFiles(files: PickedFile[], rule: FileRule, existingCount = 0): string | null {
  if (rule.maxCount && files.length + existingCount > rule.maxCount) {
    return `Chỉ được chọn tối đa ${rule.maxCount} file.`;
  }
  for (const file of files) {
    const ext = getExtension(file.name);
    if (!rule.extensions.includes(ext)) {
      return `File "${file.name}" có định dạng .${ext || '?'} không được hỗ trợ. Cho phép: ${rule.extensions
        .map(e => '.' + e)
        .join(', ')}.`;
    }
    if (file.size && file.size > rule.maxSizeMb * MB) {
      return `File "${file.name}" vượt quá ${rule.maxSizeMb}MB.`;
    }
  }
  return null;
}

/** MIME type theo đuôi file (dự phòng khi picker không trả về). */
export function mimeFromName(name: string): string {
  const map: Record<string, string> = {
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    txt: 'text/plain',
    md: 'text/markdown',
    json: 'application/json',
    js: 'text/javascript',
    ts: 'text/plain',
    tsx: 'text/plain',
    java: 'text/x-java-source',
    c: 'text/x-c',
    cpp: 'text/x-c++src',
    py: 'text/x-python',
  };
  return map[getExtension(name)] ?? 'application/octet-stream';
}

/** Tên file an toàn để lưu: bỏ ký tự cấm trên hệ thống file. */
export function sanitizeFileName(value: string, fallback = 'file') {
  const cleaned = decodeFileName(value)
    // eslint-disable-next-line no-control-regex -- bỏ ký tự điều khiển khỏi tên file
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || fallback;
}
