import { getExtension } from './file';

/**
 * Xem trước tệp trong app.
 * - PDF: tự hiển thị bằng pdf.js trong WebView (không phụ thuộc Google Docs Viewer).
 * - Định dạng khác (Word…), hoặc khi pdf.js lỗi: Google Docs Viewer như bản Web.
 *   Viewer này thỉnh thoảng trả trang trắng mà không báo lỗi → tự phát hiện và tải lại.
 */

export const PDFJS_VERSION = '3.11.174';
/** Hai CDN độc lập: CDN đầu lỗi thì thử CDN sau. */
export const PDFJS_CDNS = [
  `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}`,
  `https://unpkg.com/pdfjs-dist@${PDFJS_VERSION}`,
];
/** Số lần mở Google Docs Viewer (lần đầu + tải lại) trước khi báo không xem được. */
export const GVIEW_MAX_ATTEMPTS = 3;
/** Không nhận được tín hiệu nào trong khoảng này → coi như lỗi. */
export const PDF_SILENCE_TIMEOUT_MS = 20000;
/** Lưới an toàn cho Google Docs Viewer khi không có tín hiệu nào (kể cả chưa tải xong trang). */
export const GVIEW_TIMEOUT_MS = 25000;
/**
 * Trang Google tải xong mà đoạn kiểm tra không lên tiếng → trang trắng (Google trả rỗng).
 * Trang bình thường báo "alive" gần như ngay lập tức.
 */
export const GVIEW_SILENT_AFTER_LOAD_MS = 4000;

export type PreviewMode = 'pdfjs' | 'gview' | 'failed';

export interface PreviewState {
  /** Cách mở ban đầu theo loại tệp, dùng khi bấm "Thử lại". */
  start: PreviewMode;
  mode: PreviewMode;
  /** Lần tải lại Google Docs Viewer (0 = lần đầu). */
  attempt: number;
  /** Tăng mỗi lần bấm "Thử lại" để WebView được tạo mới hoàn toàn. */
  round: number;
  /** Đã thấy nội dung tệp (ẩn lớp "Đang tải"). */
  ready: boolean;
  /** Tiến độ tải PDF (0–100), chưa biết thì null. */
  progress: number | null;
  /** Tăng mỗi khi trình xem báo còn đang chạy → tính lại thời gian chờ. */
  beat: number;
  /** Google Docs Viewer: WebView đã tải xong trang (lần thử hiện tại). */
  loaded: boolean;
  /** Google Docs Viewer: đoạn kiểm tra trong trang đã chạy (trang không rỗng). */
  alive: boolean;
}

export type PreviewEvent =
  | { type: 'ready' }
  | { type: 'progress'; percent: number }
  | { type: 'alive' }
  /** `attempt`: sự kiện thuộc lần thử nào — sự kiện của lần thử cũ bị bỏ qua. */
  | { type: 'loaded'; attempt: number }
  | { type: 'pdf-failed' }
  | { type: 'gview-blank'; attempt?: number }
  | { type: 'retry' };

const FRESH_ATTEMPT = { ready: false, progress: null, loaded: false, alive: false } as const;

export function initialPreviewState(fileName: string): PreviewState {
  const start: PreviewMode = getExtension(fileName) === 'pdf' ? 'pdfjs' : 'gview';
  return { start, mode: start, attempt: 0, round: 0, beat: 0, ...FRESH_ATTEMPT };
}

export function previewReducer(state: PreviewState, event: PreviewEvent): PreviewState {
  switch (event.type) {
    case 'ready':
      return state.ready || state.mode === 'failed' ? state : { ...state, ready: true };
    case 'progress':
      return state.ready || state.mode !== 'pdfjs'
        ? state
        : { ...state, progress: Math.max(0, Math.min(100, Math.round(event.percent))), beat: state.beat + 1 };
    case 'alive':
      return state.ready || state.mode === 'failed' ? state : { ...state, beat: state.beat + 1, alive: true };
    case 'loaded':
      return state.mode !== 'gview' || state.ready || event.attempt !== state.attempt ? state : { ...state, loaded: true };
    case 'pdf-failed':
      // pdf.js không chạy được (mất CDN, tệp lỗi…) → chuyển sang Google Docs Viewer
      return state.mode === 'pdfjs' && !state.ready ? { ...state, mode: 'gview', attempt: 0, ...FRESH_ATTEMPT } : state;
    case 'gview-blank':
      if (state.mode !== 'gview' || state.ready) return state;
      if (event.attempt !== undefined && event.attempt !== state.attempt) return state;
      return state.attempt + 1 < GVIEW_MAX_ATTEMPTS
        ? { ...state, attempt: state.attempt + 1, ...FRESH_ATTEMPT }
        : { ...state, mode: 'failed' };
    case 'retry':
      return { ...state, mode: state.start, attempt: 0, round: state.round + 1, ...FRESH_ATTEMPT };
  }
}

/** Google Docs Viewer; lần tải lại thêm tham số để không dùng lại kết quả cũ. */
export function gviewUrl(fileUrl: string, attempt = 0): string {
  const base = `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(fileUrl)}`;
  return attempt > 0 ? `${base}&retry=${attempt}` : base;
}

/**
 * Chạy trong trang Google Docs Viewer: báo "alive" ngay (trang không rỗng), báo "ready" khi đã có
 * ảnh trang tài liệu, báo "blank" nếu sau ~15 giây vẫn chưa có trang nào.
 */
export const GVIEW_CHECK_JS = `(function () {
  var tries = 0;
  function post(m) { window.ReactNativeWebView && window.ReactNativeWebView.postMessage(m); }
  post('gview:alive');
  function hasPage() {
    var imgs = document.images || [];
    for (var i = 0; i < imgs.length; i++) {
      if (imgs[i].complete && imgs[i].naturalWidth >= 200) return true;
    }
    return false;
  }
  function check() {
    if (hasPage()) { post('gview:ready'); return; }
    if (++tries >= 30) { post('gview:blank'); return; }
    setTimeout(check, 500);
  }
  check();
})();
true;`;

/** Đổi tin nhắn từ WebView thành sự kiện cho previewReducer. */
export function parsePreviewMessage(data: string): PreviewEvent | null {
  if (data === 'gview:ready') return { type: 'ready' };
  if (data === 'gview:blank') return { type: 'gview-blank' };
  if (data === 'gview:alive') return { type: 'alive' };
  try {
    const msg = JSON.parse(data) as { type?: string; percent?: number };
    if (msg.type === 'pdf:ready') return { type: 'ready' };
    if (msg.type === 'pdf:lib') return { type: 'alive' };
    if (msg.type === 'pdf:error') return { type: 'pdf-failed' };
    if (msg.type === 'pdf:progress' && typeof msg.percent === 'number') return { type: 'progress', percent: msg.percent };
  } catch {
    // tin nhắn khác (không phải của trình xem) → bỏ qua
  }
  return null;
}

/** Trang HTML hiển thị PDF bằng pdf.js: vẽ lần lượt từng trang vừa chiều ngang màn hình. */
export function pdfViewerHtml(fileUrl: string): string {
  // JSON.stringify + thoát "<" để URL không thể đóng thẻ <script>
  const config = JSON.stringify({ url: fileUrl, cdns: PDFJS_CDNS }).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=5, user-scalable=yes" />
<style>
  html, body { margin: 0; padding: 0; background: #525659; }
  #pages { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 10px 0 24px; }
  canvas { display: block; width: calc(100% - 20px); height: auto; background: #fff; box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35); }
</style>
</head>
<body>
<div id="pages"></div>
<script>
(function () {
  var CFG = ${config};
  function post(m) { window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify(m)); }
  function fail(e) { post({ type: 'pdf:error', message: String((e && e.message) || e) }); }

  function loadLib(i) {
    if (i >= CFG.cdns.length) { fail('Không tải được pdf.js'); return; }
    var s = document.createElement('script');
    s.src = CFG.cdns[i] + '/legacy/build/pdf.min.js';
    s.onload = function () {
      if (!window.pdfjsLib) { loadLib(i + 1); return; }
      post({ type: 'pdf:lib' });
      openDoc(CFG.cdns[i]);
    };
    s.onerror = function () { loadLib(i + 1); };
    document.head.appendChild(s);
  }

  function openDoc(base) {
    var lib = window.pdfjsLib;
    lib.GlobalWorkerOptions.workerSrc = base + '/legacy/build/pdf.worker.min.js';
    var task = lib.getDocument({
      url: CFG.url,
      disableRange: true,
      disableStream: true,
      // Chặn PDF độc chạy mã qua font (CVE-2024-4367) — cách khắc phục chính thức cho pdf.js < 4.2.67
      isEvalSupported: false,
      cMapUrl: base + '/cmaps/',
      cMapPacked: true,
      standardFontDataUrl: base + '/standard_fonts/'
    });
    var lastStep = -1;
    task.onProgress = function (p) {
      if (!p.total) return;
      var step = Math.floor((p.loaded / p.total) * 10);
      if (step !== lastStep) { lastStep = step; post({ type: 'pdf:progress', percent: (p.loaded / p.total) * 100 }); }
    };
    task.promise.then(render, fail);
  }

  var shown = false;

  function render(pdf) {
    var box = document.getElementById('pages');
    var cssWidth = Math.max(200, box.clientWidth - 20);
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    var chain = Promise.resolve();
    for (var n = 1; n <= pdf.numPages; n++) {
      chain = chain.then(drawPage.bind(null, pdf, n, box, cssWidth, ratio));
    }
    chain.catch(function (e) { if (!shown) fail(e); });
  }

  function drawPage(pdf, n, box, cssWidth, ratio) {
    return pdf.getPage(n).then(function (page) {
      var base = page.getViewport({ scale: 1 });
      var viewport = page.getViewport({ scale: (cssWidth / base.width) * ratio });
      var canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      box.appendChild(canvas);
      return page.render({ canvasContext: canvas.getContext('2d'), viewport: viewport }).promise.then(function () {
        if (!shown) { shown = true; post({ type: 'pdf:ready', pages: pdf.numPages }); }
      });
    });
  }

  loadLib(0);
})();
</script>
</body>
</html>`;
}
