import React from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';
import { Search, X } from 'lucide-react-native';
import { colors, radius, spacing, typography, Tone, toneColors } from '../../theme';
import { AppText } from './AppText';

export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Tìm kiếm…',
  onSubmit,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onSubmit?: () => void;
}) {
  return (
    <View style={styles.search}>
      <Search size={18} color={colors.textMuted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        style={styles.searchInput}
        returnKeyType="search"
        onSubmitEditing={onSubmit}
        accessibilityLabel={placeholder}
        autoCorrect={false}
      />
      {value ? (
        <Pressable
          onPress={() => {
            onChangeText('');
            onSubmit?.();
          }}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Xóa tìm kiếm">
          <X size={16} color={colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

export interface ChipOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

/** Nhóm chip lọc cuộn ngang. */
export function ChipGroup<T extends string>({
  options,
  value,
  onChange,
  scroll = true,
}: {
  options: ChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
  scroll?: boolean;
}) {
  const chips = options.map(option => {
    const active = option.value === value;
    return (
      <Pressable
        key={option.value}
        onPress={() => onChange(option.value)}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        style={[styles.chip, active && styles.chipActive]}>
        <AppText variant="captionStrong" color={active ? colors.textInverse : colors.textSecondary}>
          {option.label}
          {typeof option.count === 'number' ? ` · ${option.count}` : ''}
        </AppText>
      </Pressable>
    );
  });
  if (!scroll) {
    return <View style={styles.chipWrap}>{chips}</View>;
  }
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
      {chips}
    </ScrollView>
  );
}

/** Thanh tab dạng segmented (2–4 lựa chọn, chia đều chiều ngang). */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: ChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.segmented} accessibilityRole="tablist">
      {options.map(option => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[styles.segment, active && styles.segmentActive]}>
            <AppText variant="captionStrong" color={active ? colors.primary : colors.textSecondary} numberOfLines={1}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ProgressBar({ value, tone = 'primary', height = 8 }: { value: number; tone?: Tone; height?: number }) {
  const pct = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  return (
    <View
      style={[styles.track, { height, borderRadius: height / 2 }]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}>
      <View style={[styles.fill, { width: `${pct * 100}%`, backgroundColor: toneColors[tone].fg, borderRadius: height / 2 }]} />
    </View>
  );
}

export function SwitchRow({
  label,
  description,
  value,
  onValueChange,
  disabled,
}: {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.switchRow}>
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{label}</AppText>
        {description ? (
          <AppText variant="caption" secondary>
            {description}
          </AppText>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ true: colors.primary, false: colors.border }}
        thumbColor="#FFFFFF"
        accessibilityLabel={label}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    minHeight: 46,
  },
  searchInput: { flex: 1, ...typography.body, color: colors.text, paddingVertical: 8 },
  chipRow: { gap: spacing.sm, paddingRight: spacing.lg },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 36,
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  segmented: {
    flexGrow: 1,
    flexDirection: 'row',
    backgroundColor: '#F1EEEE',
    borderRadius: radius.md,
    padding: 4,
  },
  // flexGrow (không dùng flex: 1) để tab vẫn giữ khoảng đệm khi nằm trong ScrollView ngang
  segment: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: radius.sm,
  },
  segmentActive: { backgroundColor: colors.surface },
  track: { backgroundColor: '#EDE8E8', overflow: 'hidden', width: '100%' },
  fill: { height: '100%' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xs },
});
