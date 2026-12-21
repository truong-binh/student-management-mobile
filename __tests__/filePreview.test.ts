import {
  GVIEW_CHECK_JS,
  GVIEW_MAX_ATTEMPTS,
  PDFJS_CDNS,
  gviewUrl,
  initialPreviewState,
  parsePreviewMessage,
  pdfViewerHtml,
  previewReducer,
  type PreviewState,
} from '../src/utils/filePreview';

describe('initialPreviewState', () => {
  it('PDF mở bằng pdf.js, định dạng khác mở bằng Google Docs Viewer', () => {
    expect(initialPreviewState('De_cuong.PDF').mode).toBe('pdfjs');
    expect(initialPreviewState('bai_tap.docx').mode).toBe('gview');
    expect(initialPreviewState('bai_tap.docx').start).toBe('gview');
  });
});

describe('previewReducer', () => {
  const pdf = initialPreviewState('a.pdf');
  const doc = initialPreviewState('a.docx');

  it('pdf.js lỗi → chuyển sang Google Docs Viewer', () => {
    expect(previewReducer(pdf, { type: 'pdf-failed' })).toMatchObject({ mode: 'gview', attempt: 0, ready: false });
  });

  it('không chuyển khi PDF đã hiện', () => {
    const shown = previewReducer(pdf, { type: 'ready' });
    expect(previewReducer(shown, { type: 'pdf-failed' })).toBe(shown);
  });

  it('trang trắng → tải lại, quá số lần thì báo lỗi', () => {
    let s: PreviewState = doc;
    for (let i = 1; i < GVIEW_MAX_ATTEMPTS; i++) {
      s = previewReducer(s, { type: 'gview-blank' });
      expect(s).toMatchObject({ mode: 'gview', attempt: i });
    }
    s = previewReducer(s, { type: 'gview-blank' });
    expect(s.mode).toBe('failed');
  });

  it('bỏ qua sự kiện của lần thử cũ (onError + onLoadEnd của cùng một lần tải)', () => {
    const second = previewReducer(doc, { type: 'gview-blank', attempt: 0 });
    expect(second.attempt).toBe(1);
    // báo trắng thứ hai của lần 0 không được đẩy sang lần 2
    expect(previewReducer(second, { type: 'gview-blank', attempt: 0 })).toBe(second);
    // "tải xong" của lần 0 không được tính cho lần 1
    expect(previewReducer(second, { type: 'loaded', attempt: 0 })).toBe(second);
    expect(previewReducer(second, { type: 'loaded', attempt: 1 }).loaded).toBe(true);
  });

  it('lần thử mới bắt đầu sạch (chưa tải xong, chưa có tín hiệu)', () => {
    let s = previewReducer(doc, { type: 'loaded', attempt: 0 });
    s = previewReducer(s, { type: 'alive' });
    expect(s).toMatchObject({ loaded: true, alive: true });
    expect(previewReducer(s, { type: 'gview-blank' })).toMatchObject({ attempt: 1, loaded: false, alive: false });
  });

  it('bỏ qua báo trắng khi tài liệu đã hiện', () => {
    const shown = previewReducer(doc, { type: 'ready' });
    expect(previewReducer(shown, { type: 'gview-blank' })).toBe(shown);
  });

  it('"Thử lại" quay về cách mở ban đầu và tạo WebView mới', () => {
    let s = previewReducer(pdf, { type: 'pdf-failed' });
    for (let i = 0; i < GVIEW_MAX_ATTEMPTS; i++) s = previewReducer(s, { type: 'gview-blank' });
    expect(s.mode).toBe('failed');
    const again = previewReducer(s, { type: 'retry' });
    expect(again).toMatchObject({ mode: 'pdfjs', attempt: 0, round: 1, ready: false });
  });

  it('tiến độ tải được giới hạn 0–100, chỉ dùng cho pdf.js', () => {
    expect(previewReducer(pdf, { type: 'progress', percent: 41.6 }).progress).toBe(42);
    expect(previewReducer(pdf, { type: 'progress', percent: 130 }).progress).toBe(100);
    expect(previewReducer(doc, { type: 'progress', percent: 50 })).toBe(doc);
  });

  it('mỗi tín hiệu "còn chạy" tính lại thời gian chờ, kể cả khi tiến độ không đổi', () => {
    const a = previewReducer(pdf, { type: 'alive' });
    const b = previewReducer(a, { type: 'progress', percent: 0 });
    const c = previewReducer(b, { type: 'progress', percent: 0 });
    expect([a.beat, b.beat, c.beat]).toEqual([1, 2, 3]);
    expect(previewReducer(previewReducer(pdf, { type: 'ready' }), { type: 'alive' }).beat).toBe(0);
  });
});

describe('gviewUrl', () => {
  it('mã hoá URL tệp, lần tải lại thêm tham số mới', () => {
    const url = 'https://res.cloudinary.com/x/raw/upload/a b.pdf';
    expect(gviewUrl(url)).toBe(`https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(url)}`);
    expect(gviewUrl(url, 2)).toMatch(/&retry=2$/);
  });
});

describe('parsePreviewMessage', () => {
  it('đọc tin nhắn của cả hai trình xem, bỏ qua tin lạ', () => {
    expect(parsePreviewMessage('gview:ready')).toEqual({ type: 'ready' });
    expect(parsePreviewMessage('gview:blank')).toEqual({ type: 'gview-blank' });
    expect(parsePreviewMessage('gview:alive')).toEqual({ type: 'alive' });
    expect(parsePreviewMessage(JSON.stringify({ type: 'pdf:ready', pages: 2 }))).toEqual({ type: 'ready' });
    expect(parsePreviewMessage(JSON.stringify({ type: 'pdf:error', message: 'x' }))).toEqual({ type: 'pdf-failed' });
    expect(parsePreviewMessage(JSON.stringify({ type: 'pdf:progress', percent: 30 }))).toEqual({ type: 'progress', percent: 30 });
    expect(parsePreviewMessage(JSON.stringify({ type: 'pdf:lib' }))).toEqual({ type: 'alive' });
    expect(parsePreviewMessage('xin chào')).toBeNull();
    expect(parsePreviewMessage('{"type":"khac"}')).toBeNull();
  });
});

/** Chạy đoạn script nhúng trong trang pdf.js với DOM giả để kiểm tra luồng thật. */
function runPdfPage(html: string, lib: unknown, opts: { cdnFails?: number } = {}) {
  const script = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));
  const posted: Array<Record<string, unknown>> = [];
  const loadedScripts: string[] = [];
  const pages: unknown[] = [];
  const win: Record<string, unknown> = {
    devicePixelRatio: 3,
    ReactNativeWebView: { postMessage: (m: string) => posted.push(JSON.parse(m)) },
  };
  const doc = {
    head: {
      appendChild: (el: { src: string; onload: () => void; onerror: () => void }) => {
        loadedScripts.push(el.src);
        setTimeout(() => {
          if (loadedScripts.length <= (opts.cdnFails ?? 0)) return el.onerror();
          win.pdfjsLib = lib;
          el.onload();
        });
      },
    },
    createElement: (tag: string) => (tag === 'canvas' ? { getContext: () => ({}) } : {}),
    getElementById: () => ({ clientWidth: 400, firstChild: null, appendChild: (c: unknown) => pages.push(c) }),
  };
  // eslint-disable-next-line no-new-func
  new Function('window', 'document', script)(win, doc);
  return { posted, loadedScripts, pages };
}

function fakePdfLib(numPages: number, fail = false) {
  const options: Record<string, unknown>[] = [];
  return {
    options,
    GlobalWorkerOptions: { workerSrc: '' },
    getDocument(o: Record<string, unknown>) {
      options.push(o);
      const task: { promise: Promise<unknown>; onProgress?: (p: { loaded: number; total: number }) => void } = {
        promise: Promise.resolve(),
      };
      task.promise = new Promise((resolve, reject) =>
        setTimeout(() => {
          task.onProgress?.({ loaded: 50, total: 100 });
          if (fail) return reject(new Error('Invalid PDF structure'));
          resolve({
            numPages,
            getPage: () =>
              Promise.resolve({
                getViewport: ({ scale }: { scale: number }) => ({ width: 600 * scale, height: 800 * scale }),
                render: () => ({ promise: Promise.resolve() }),
              }),
          });
        }),
      );
      return task;
    },
  };
}

/** Chờ đủ số lượt hàng đợi cho các setTimeout lồng nhau + promise trong script (không phụ thuộc tốc độ máy). */
const flush = async () => {
  for (let i = 0; i < 20; i++) await new Promise<void>(r => setTimeout(() => r(), 0));
};

describe('pdfViewerHtml', () => {
  it('không để URL đóng được thẻ <script>', () => {
    const html = pdfViewerHtml('https://x.com/a.pdf?q=</script><script>alert(1)</script>');
    expect(html.match(/<\/script>/g)).toHaveLength(1);
  });

  it('dùng bản legacy của pdf.js trên cả hai CDN', () => {
    const html = pdfViewerHtml('https://x.com/a.pdf');
    PDFJS_CDNS.forEach(cdn => expect(html).toContain(cdn));
    expect(html).toContain('/legacy/build/pdf.min.js');
  });

  it('tải pdf.js, vẽ đủ các trang và báo đã hiện', async () => {
    const lib = fakePdfLib(3);
    const { posted, pages, loadedScripts } = runPdfPage(pdfViewerHtml('https://x.com/a.pdf'), lib);
    await flush();
    expect(loadedScripts).toHaveLength(1);
    expect(lib.options[0]).toMatchObject({ url: 'https://x.com/a.pdf', disableRange: true, disableStream: true, isEvalSupported: false });
    expect(posted[0].type).toBe('pdf:lib');
    expect(lib.GlobalWorkerOptions.workerSrc).toBe(`${PDFJS_CDNS[0]}/legacy/build/pdf.worker.min.js`);
    expect(pages).toHaveLength(3);
    expect(posted.filter(m => m.type === 'pdf:ready')).toHaveLength(1);
    expect(posted.some(m => m.type === 'pdf:progress')).toBe(true);
  });

  it('CDN đầu lỗi thì dùng CDN dự phòng', async () => {
    const lib = fakePdfLib(1);
    const { posted, loadedScripts } = runPdfPage(pdfViewerHtml('https://x.com/a.pdf'), lib, { cdnFails: 1 });
    await flush();
    expect(loadedScripts[1]).toContain(PDFJS_CDNS[1]);
    expect(posted.some(m => m.type === 'pdf:ready')).toBe(true);
  });

  it('mất cả hai CDN hoặc tệp hỏng → báo lỗi để chuyển cách xem', async () => {
    const noCdn = runPdfPage(pdfViewerHtml('https://x.com/a.pdf'), fakePdfLib(1), { cdnFails: 2 });
    const broken = runPdfPage(pdfViewerHtml('https://x.com/a.pdf'), fakePdfLib(1, true));
    await flush();
    expect(noCdn.posted.map(m => m.type)).toEqual(['pdf:error']);
    expect(broken.posted.some(m => m.type === 'pdf:error')).toBe(true);
    expect(broken.posted.some(m => m.type === 'pdf:ready')).toBe(false);
  });
});

describe('GVIEW_CHECK_JS', () => {
  function runCheck(images: Array<{ complete: boolean; naturalWidth: number }>) {
    const posted: string[] = [];
    jest.useFakeTimers();
    // eslint-disable-next-line no-new-func
    new Function('window', 'document', GVIEW_CHECK_JS)({ ReactNativeWebView: { postMessage: (m: string) => posted.push(m) } }, { images });
    jest.advanceTimersByTime(20000);
    jest.useRealTimers();
    return posted;
  }

  it('báo ready khi đã có ảnh trang tài liệu', () => {
    expect(runCheck([{ complete: true, naturalWidth: 816 }])).toEqual(['gview:alive', 'gview:ready']);
  });

  it('báo blank khi trang vẫn trống (chỉ có icon nhỏ hoặc không có gì)', () => {
    expect(runCheck([])).toEqual(['gview:alive', 'gview:blank']);
    expect(runCheck([{ complete: true, naturalWidth: 24 }])).toEqual(['gview:alive', 'gview:blank']);
  });
});
