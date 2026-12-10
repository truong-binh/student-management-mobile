import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Lock, Plus, Trash2 } from 'lucide-react-native';
import { GRADE_COMPONENT_TYPES } from '../constants';
import { colors, radius, spacing } from '../theme';
import type { GradeComponent, GradeComponentType } from '../types/models';
import { AppText } from './ui/AppText';
import { Button } from './ui/Button';
import { ChipGroup, ProgressBar } from './ui/Controls';
import { IconButton } from './ui/Layout';
import { TextField } from './ui/TextField';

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

const TYPE_OPTIONS: { value: GradeComponentType; label: string }[] = (
  ['ASSIGNMENT', 'MIDTERM', 'OTHER'] as GradeComponentType[]
).map(t => ({ value: t, label: GRADE_COMPONENT_TYPES[t] }));

export function GradeComponentsEditor({
  items,
  onChange,
  disabled,
}: {
  items: EditableComponent[];
  onChange: (items: EditableComponent[]) => void;
  disabled?: boolean;
}) {
  const total = totalWeight(items);
  const update = (key: string, patch: Partial<EditableComponent>) =>
    onChange(items.map(i => (i.key === key ? { ...i, ...patch } : i)));

  return (
    <View style={styles.root}>
      <View style={styles.totalRow}>
        <AppText variant="bodyStrong">Tổng hệ số</AppText>
        <AppText variant="h3" color={total === 100 ? colors.success : colors.danger}>
          {total}%
        </AppText>
      </View>
      <ProgressBar value={Math.min(total, 100) / 100} tone={total === 100 ? 'success' : total > 100 ? 'danger' : 'warning'} />
      {items.map(item => (
        <View key={item.key} style={styles.item}>
          <View style={styles.itemHead}>
            <AppText variant="captionStrong" color={colors.primary}>
              {GRADE_COMPONENT_TYPES[item.type]}
            </AppText>
            {item.isMandatory ? (
              <View style={styles.locked}>
                <Lock size={12} color={colors.textMuted} />
                <AppText variant="small" muted>
                  Bắt buộc
                </AppText>
              </View>
            ) : (
              <IconButton
                icon={Trash2}
                label={`Xóa đầu điểm ${item.name}`}
                color={colors.danger}
                size={18}
                disabled={disabled}
                onPress={() => onChange(items.filter(i => i.key !== item.key))}
              />
            )}
          </View>
          <View style={styles.fields}>
            <View style={styles.nameField}>
              <TextField
                label="Tên đầu điểm"
                value={item.name}
                onChangeText={name => update(item.key, { name })}
                editable={!disabled}
                maxLength={60}
              />
            </View>
            <View style={styles.weightField}>
              <TextField
                label="Hệ số (%)"
                value={item.weight}
                onChangeText={weight => update(item.key, { weight: weight.replace(',', '.') })}
                keyboardType="decimal-pad"
                editable={!disabled}
                maxLength={5}
              />
            </View>
          </View>
          {!item.isMandatory ? (
            <ChipGroup<GradeComponentType>
              value={item.type}
              onChange={type => update(item.key, { type })}
              options={TYPE_OPTIONS}
              scroll={false}
            />
          ) : null}
        </View>
      ))}
      <Button
        title="Thêm đầu điểm"
        icon={Plus}
        variant="outline"
        disabled={disabled}
        onPress={() =>
          onChange([
            ...items,
            { key: `new-${seq++}`, name: 'Đầu điểm mới', type: 'OTHER', weight: '0', isMandatory: false },
          ])
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  item: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.xs,
  },
  itemHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 32 },
  locked: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  fields: { flexDirection: 'row', gap: spacing.sm },
  nameField: { flex: 1 },
  weightField: { width: 96 },
});
