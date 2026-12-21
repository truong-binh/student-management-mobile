import { cleanSuggestion, groupReviewByLine, pickCodeFile, reviewLine, reviewSeverity } from '../src/utils/codeReview';

describe('cleanSuggestion', () => {
  it('bỏ dòng tên ngôn ngữ còn sót sau khi backend xoá dấu ```', () => {
    const raw = ['Thêm expiresIn vào jwt.sign, ví dụ:', 'js', 'function signToken(user) {', '  return jwt.sign(p, S, { expiresIn: "2h" });', '}'];
    expect(cleanSuggestion(raw.join('\n'))).toBe([raw[0], ...raw.slice(2)].join('\n'));
  });

  it('bỏ dấu ``` còn nguyên, giữ code và câu chữ bình thường', () => {
    expect(cleanSuggestion(['Sửa như sau:', '```python', 'print(x)', '```'].join('\n'))).toBe('Sửa như sau:\nprint(x)');
    expect(cleanSuggestion('Dùng const thay cho var.')).toBe('Dùng const thay cho var.');
    expect(cleanSuggestion('if (c) {\n  return a;\n}')).toBe('if (c) {\n  return a;\n}');
  });
});

describe('reviewSeverity', () => {
  it('nhận diện cảnh báo / gợi ý / lỗi như bản Web', () => {
    expect(reviewSeverity({ issue: 'Nên kiểm tra đầu vào' })).toBe('warning');
    expect(reviewSeverity({ issue: 'Có thể tối ưu vòng lặp' })).toBe('suggestion');
    expect(reviewSeverity({ issue: 'Thiếu dấu ngoặc kép' })).toBe('error');
  });
});

describe('reviewLine', () => {
  it('đọc được số dòng dạng chuỗi từ backend', () => {
    expect(reviewLine({ line: '12' as unknown as number })).toBe(12);
    expect(reviewLine({ line: 3 })).toBe(3);
    expect(reviewLine({})).toBe(0);
    expect(reviewLine({ line: 'abc' as unknown as number })).toBe(0);
  });
});

describe('groupReviewByLine', () => {
  it('gom theo dòng, đưa dòng không hợp lệ vào nhận xét chung', () => {
    const items = [{ line: 1, issue: 'a' }, { line: 1, issue: 'b' }, { line: 9, issue: 'c' }, { issue: 'd' }];
    const { byLine, general } = groupReviewByLine(items, 5);
    expect(byLine.get(1)?.map(i => i.issue)).toEqual(['a', 'b']);
    expect(general.map(i => i.issue)).toEqual(['c', 'd']);
  });
});

describe('pickCodeFile', () => {
  it('chọn file mã nguồn đầu tiên, bỏ qua PDF', () => {
    const files = [
      { fileUrl: 'https://x/raw/upload/report.pdf', fileName: 'report.pdf' },
      { fileUrl: 'https://x/raw/upload/1778_vd.py', fileName: 'vd.py' },
    ];
    expect(pickCodeFile(files)).toEqual({ url: 'https://x/raw/upload/1778_vd.py', name: 'vd.py' });
    expect(pickCodeFile([files[0]])).toBeNull();
    expect(pickCodeFile(undefined, 'https://x/raw/upload/main.java')?.name).toMatch(/java$/);
  });
});
