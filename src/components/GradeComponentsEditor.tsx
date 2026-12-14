import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Lock, Plus, Trash2 } from 'lucide-react-native';
import { GRADE_COMPONENT_TYPES } from '../constants';
import { colors, radius, spacing } from '../theme';
import type { GradeComponentType } from '../types/models';
import { EditableComponent, totalWeight } from '../utils/gradeComponents';
import { AppText } from './ui/AppText';
import { Button } from './ui/Button';
import { ChipGroup, ProgressBar } from './ui/Controls';
import { IconButton } from './ui/Layout';
import { TextField } from './ui/TextField';

export type { EditableComponent } from '../utils/gradeComponents';
export { toEditable, validateComponents, totalWeight, toPayload } from '../utils/gradeComponents';

let seq = 1000;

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
