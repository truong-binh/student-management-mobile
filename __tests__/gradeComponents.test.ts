import { toEditable, toPayload, totalWeight, validateComponents } from '../src/utils/gradeComponents';
import { DEFAULT_GRADE_COMPONENTS } from '../src/constants';

describe('cấu trúc điểm (khớp validateGradeComponents của backend)', () => {
  it('mặc định hợp lệ, tổng 100%', () => {
    const items = toEditable(DEFAULT_GRADE_COMPONENTS);
    expect(totalWeight(items)).toBe(100);
    expect(validateComponents(items)).toBeNull();
  });
  it('tổng khác 100%', () => {
    const items = toEditable(DEFAULT_GRADE_COMPONENTS);
    items[1].weight = '20';
    expect(validateComponents(items)).toMatch(/105%/);
  });
  it('bắt buộc có Điểm danh và Cuối kỳ', () => {
    const items = toEditable(DEFAULT_GRADE_COMPONENTS).filter(i => i.type !== 'ATTENDANCE');
    items[0].weight = String(Number(items[0].weight) + 10);
    expect(validateComponents(items)).toMatch(/Điểm danh và Điểm cuối kỳ/);
  });
  it('hệ số không hợp lệ', () => {
    const items = toEditable(DEFAULT_GRADE_COMPONENTS);
    items[0].weight = 'abc';
    expect(validateComponents(items)).toMatch(/từ 0 đến 100/);
  });
  it('toPayload đổi hệ số về số và bỏ key', () => {
    const payload = toPayload(toEditable(DEFAULT_GRADE_COMPONENTS));
    expect(payload[0]).toEqual({ name: 'Điểm danh', type: 'ATTENDANCE', weight: 10, isMandatory: true });
    expect(payload.reduce((s, c) => s + c.weight, 0)).toBe(100);
  });
});
