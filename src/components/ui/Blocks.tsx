import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { ChevronRight, LucideIcon } from 'lucide-react-native';
import { colors, radius, spacing, Tone, toneColors, TOUCH_MIN } from '../../theme';
import { AppText } from './AppText';

/** Ô thống kê theo thẻ "Tổng quan" bản Web: nhãn đỏ, số lớn, icon thương hiệu bên phải. */
export function StatTile({
  label,
  value,
  icon: Icon,
  hint,
  onPress,
  style,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  hint?: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : 'summary'}
      accessibilityLabel={`${label}: ${value}`}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed, style]}>
      <View style={styles.tileLabel}>
        <AppText variant="small" color={colors.textInverse} numberOfLines={2} style={styles.tileLabelText}>
          {label}
        </AppText>
      </View>
      <View style={styles.tileBody}>
        <AppText style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </AppText>
        <Icon size={20} color={colors.primary} strokeWidth={2.25} />
      </View>
      {hint ? (
        <AppText variant="small" muted numberOfLines={1} style={styles.hint}>
          {hint}
        </AppText>
      ) : null}
    </Pressable>
  );
}

/** Hàng danh sách dạng menu (icon + tiêu đề + mô tả + mũi tên). */
export function ListRow({
  title,
  subtitle,
  icon: Icon,
  tone = 'primary',
  onPress,
  right,
  danger,
  showChevron = true,
}: {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  tone?: Tone;
  onPress?: () => void;
  right?: React.ReactNode;
  danger?: boolean;
  showChevron?: boolean;
}) {
  const iconColor = danger ? colors.danger : tone === 'primary' ? colors.textSecondary : toneColors[tone].fg;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={title}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
      {Icon ? (
        <View style={styles.rowIcon}>
          <Icon size={20} color={iconColor} />
        </View>
      ) : null}
      <View style={styles.flex}>
        <AppText variant="bodyStrong" color={danger ? colors.danger : colors.text} numberOfLines={2}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" secondary numberOfLines={2}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right}
      {onPress && showChevron ? <ChevronRight size={18} color={colors.textMuted} /> : null}
    </Pressable>
  );
}

/** Hàng thông tin "Nhãn — Giá trị". */
export function InfoRow({ label, value, icon: Icon }: { label: string; value?: string | null; icon?: LucideIcon }) {
  return (
    <View style={styles.infoRow}>
      {Icon ? <Icon size={16} color={colors.textMuted} /> : null}
      <AppText variant="caption" secondary style={styles.infoLabel}>
        {label}
      </AppText>
      <AppText variant="bodyStrong" style={styles.infoValue} numberOfLines={3}>
        {value || '—'}
      </AppText>
    </View>
  );
}

/** Banner thông tin/cảnh báo trong nội dung. */
/** Nội dung chỉ gồm chuỗi/số (kể cả mảng nhiều đoạn) → phải bọc trong <Text>, nếu không RN báo lỗi và bản release bị crash. */
function isPlainText(children: React.ReactNode) {
  const parts = React.Children.toArray(children);
  return parts.length > 0 && parts.every(part => typeof part === 'string' || typeof part === 'number');
}

export function Callout({
  tone = 'info',
  icon: Icon,
  title,
  children,
}: {
  tone?: Tone;
  icon?: LucideIcon;
  title?: string;
  children?: React.ReactNode;
}) {
  const palette = toneColors[tone];
  return (
    <View style={[styles.callout, { backgroundColor: palette.bg, borderColor: palette.fg + '33' }]}>
      {Icon ? <Icon size={18} color={palette.fg} style={styles.calloutIcon} /> : null}
      <View style={styles.flex}>
        {title ? (
          <AppText variant="captionStrong" color={palette.fg}>
            {title}
          </AppText>
        ) : null}
        {isPlainText(children) ? (
          <AppText variant="caption" color={colors.textSecondary}>
            {children}
          </AppText>
        ) : (
          children
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.9 },
  tile: {
    flex: 1,
    // minWidth 0: hàng 3 thẻ (Quản lý bài tập) không tràn trên màn hình ~360dp
    minWidth: 0,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md + 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  tileLabel: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    backgroundColor: colors.primary,
    borderRadius: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  tileLabelText: { fontWeight: '700' },
  tileBody: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  tileValue: { flexShrink: 1, fontSize: 24, lineHeight: 30, fontWeight: '800', color: '#2D3748' },
  hint: { marginTop: 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: TOUCH_MIN + 12,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  rowPressed: { backgroundColor: colors.surfaceMuted },
  rowIcon: { width: 24, alignItems: 'center', justifyContent: 'center' },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, paddingVertical: 6 },
  infoLabel: { width: 110, paddingTop: 2 },
  infoValue: { flex: 1 },
  callout: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  calloutIcon: { marginTop: 1 },
});
