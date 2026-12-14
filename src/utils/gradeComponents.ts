import type { GradeComponent } from '../types/models';

/** Đầu điểm đang chỉnh trên form (hệ số dạng chuỗi để nhập liệu). */
export interface EditableComponent extends Omit<GradeComponent, 'weight'> {
  key: string;
  weight: string;
}

let seq = 0;
export function toEditable(components: GradeComponent[]): EditableComponent[] {
  return components.map(c => ({ ...c, key: c._id ?? `new-${seq++}`, weight: String(c.weight) }));
}

/** Kiểm tra giống `validateGradeComponents` của backend; trả lỗi đầu tiên hoặc null. */
export function validateComponents(items: EditableComponent[]): string | null {
  if (!items.length) {
    return 'Lớp phải có cấu trúc điểm';
  }
  for (const item of items) {
    if (!item.name.trim()) {
      return 'Tên đầu điểm không được để trống';
    }
    const w = Number(item.weight);
    if (!item.weight.trim() || Number.isNaN(w) || w < 0 || w > 100) {
      return `Hệ số của "${item.name}" phải là số từ 0 đến 100`;
    }
  }
  const total = totalWeight(items);
  if (total !== 100) {
    return `Tổng hệ số điểm phải bằng 100%. Hiện tại đang là ${total}%`;
  }
  if (!items.some(i => i.type === 'ATTENDANCE') || !items.some(i => i.type === 'FINAL_EXAM')) {
    return 'Cấu trúc điểm bắt buộc phải có Điểm danh và Điểm cuối kỳ';
  }
  return null;
}

export function totalWeight(items: EditableComponent[]) {
  return Math.round(items.reduce((sum, i) => sum + (Number(i.weight) || 0), 0) * 100) / 100;
}

export function toPayload(items: EditableComponent[]): GradeComponent[] {
  return items.map(({ key: _key, weight, ...rest }) => ({ ...rest, name: rest.name.trim(), weight: Number(weight) }));
}
