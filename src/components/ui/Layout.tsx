import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  ScrollViewProps,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { Edge, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { LucideIcon } from 'lucide-react-native';
import { colors, radius, spacing, TOUCH_MIN } from '../../theme';
import { AppText } from './AppText';

interface ScreenProps {
  children: React.ReactNode;
  /** Bọc nội dung trong ScrollView (mặc định true). */
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  edges?: Edge[];
  contentStyle?: StyleProp<ViewStyle>;
  keyboard?: boolean;
  /** Nút hành động cố định ở cuối màn hình — tự đặt trong thanh đáy, cách hai mép màn hình. */
  footer?: React.ReactNode;
  scrollProps?: ScrollViewProps;
}

/**
 * Khung màn hình: Safe Area, nền, kéo để làm mới, né bàn phím.
 * Màn hình nằm trong Native Stack có header → chỉ cần edges bottom.
 * Có `footer`: phần đệm dưới đáy (thanh điều hướng cử chỉ) nằm trong thanh đáy để nền trắng kéo liền xuống.
 */
export function Screen({
  children,
  scroll = true,
  refreshing = false,
  onRefresh,
  edges = ['bottom'],
  contentStyle,
  keyboard,
  footer,
  scrollProps,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const padBottom = edges.includes('bottom');
  const footerBar = footer ? (
    <View style={[styles.footer, { paddingBottom: spacing.md + (padBottom ? insets.bottom : 0) }]}>{footer}</View>
  ) : null;
  const safeEdges = footer ? edges.filter(edge => edge !== 'bottom') : edges;
  const body = scroll ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.content, contentStyle]}
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />
        ) : undefined
      }
      {...scrollProps}>
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex, contentStyle]}>{children}</View>
  );

  return (
    <SafeAreaView edges={safeEdges} style={styles.safe}>
      {keyboard ? (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}>
          {body}
          {footerBar}
        </KeyboardAvoidingView>
      ) : (
        <>
          {body}
          {footerBar}
        </>
      )}
    </SafeAreaView>
  );
}

/** Thanh hành động cố định ở cuối màn hình (nút Lưu, Nộp bài…). */
export function FooterBar({ children }: { children: React.ReactNode }) {
  return <View style={styles.footerBar}>{children}</View>;
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
  subtitle,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.flex}>
        <AppText variant="h3">{title}</AppText>
        {subtitle ? (
          <AppText variant="caption" secondary>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={10} accessibilityRole="button">
          <AppText variant="captionStrong" color={colors.primary}>
            {actionLabel}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

export function IconButton({
  icon: Icon,
  onPress,
  label,
  color = colors.text,
  tone,
  size = 20,
  disabled,
}: {
  icon: LucideIcon;
  onPress: () => void;
  label: string;
  color?: string;
  tone?: 'soft' | 'plain';
  size?: number;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => [
        styles.iconButton,
        tone === 'soft' && styles.iconSoft,
        pressed && styles.iconPressed,
        disabled && styles.disabled,
      ]}>
      <Icon size={size} color={color} />
    </Pressable>
  );
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.divider, style]} />;
}

export function Row({
  children,
  gap = spacing.sm,
  style,
  wrap,
}: {
  children: React.ReactNode;
  gap?: number;
  style?: StyleProp<ViewStyle>;
  wrap?: boolean;
}) {
  return <View style={[styles.row, { gap }, wrap && styles.wrap, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl, gap: spacing.lg },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  footerBar: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    flexDirection: 'row',
    gap: spacing.md,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  iconButton: {
    width: TOUCH_MIN,
    height: TOUCH_MIN,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconSoft: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  iconPressed: { backgroundColor: colors.primarySoft },
  disabled: { opacity: 0.4 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexWrap: 'wrap' },
});
