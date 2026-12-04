import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Inbox, LucideIcon, ShieldAlert, WifiOff, TriangleAlert } from 'lucide-react-native';
import { ApiError } from '../../api/client';
import { colors, radius, spacing } from '../../theme';
import { AppText } from './AppText';
import { Button } from './Button';

export function LoadingView({ label = 'Đang tải dữ liệu…', style }: { label?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.center, style]} accessibilityRole="progressbar" accessibilityLabel={label}>
      <ActivityIndicator size="large" color={colors.primary} />
      <AppText variant="caption" secondary style={styles.mt}>
        {label}
      </AppText>
    </View>
  );
}

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}

export function EmptyState({ title, description, icon: Icon = Inbox, actionLabel, onAction, compact }: EmptyStateProps) {
  return (
    <View style={[styles.center, compact ? styles.compact : styles.roomy]}>
      <View style={styles.iconCircle}>
        <Icon size={compact ? 22 : 28} color={colors.primary} />
      </View>
      <AppText variant={compact ? 'bodyStrong' : 'h3'} align="center" style={styles.mt}>
        {title}
      </AppText>
      {description ? (
        <AppText variant="caption" secondary align="center" style={styles.desc}>
          {description}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <Button title={actionLabel} onPress={onAction} size="sm" variant="secondary" style={styles.mtLg} />
      ) : null}
    </View>
  );
}

export function ErrorState({
  error,
  onRetry,
  compact,
}: {
  error: unknown;
  onRetry?: () => void;
  compact?: boolean;
}) {
  const apiError = error instanceof ApiError ? error : null;
  const isNetwork = apiError?.kind === 'network' || apiError?.kind === 'timeout';
  const isForbidden = apiError?.isForbidden;
  const Icon = isNetwork ? WifiOff : isForbidden ? ShieldAlert : TriangleAlert;
  const title = isNetwork ? 'Không có kết nối' : isForbidden ? 'Không có quyền truy cập' : 'Không tải được dữ liệu';
  const message = error instanceof Error ? error.message : 'Đã xảy ra lỗi không xác định.';
  return (
    <View style={[styles.center, compact ? styles.compact : styles.roomy]}>
      <View style={[styles.iconCircle, styles.errorCircle]}>
        <Icon size={compact ? 22 : 28} color={colors.danger} />
      </View>
      <AppText variant={compact ? 'bodyStrong' : 'h3'} align="center" style={styles.mt}>
        {title}
      </AppText>
      <AppText variant="caption" secondary align="center" style={styles.desc}>
        {message}
      </AppText>
      {onRetry && !isForbidden ? (
        <Button title="Thử lại" onPress={onRetry} size="sm" variant="outline" style={styles.mtLg} />
      ) : null}
    </View>
  );
}

/** Khối xám nhấp nháy dùng làm skeleton khi tải. */
export function Skeleton({ height = 16, width = '100%', style }: { height?: number; width?: number | `${number}%`; style?: StyleProp<ViewStyle> }) {
  const opacity = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 650, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 650, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return <Animated.View style={[styles.skeleton, { height, width, opacity }, style]} />;
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <View style={styles.skeletonList} accessibilityLabel="Đang tải">
      {Array.from({ length: rows }).map((_, index) => (
        <View key={index} style={styles.skeletonCard}>
          <Skeleton height={14} width="45%" />
          <Skeleton height={12} width="85%" style={styles.mt} />
          <Skeleton height={12} width="60%" style={styles.mtSm} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  roomy: { paddingVertical: spacing.xxxl * 1.5 },
  compact: { paddingVertical: spacing.xl },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorCircle: { backgroundColor: colors.dangerSoft },
  mt: { marginTop: spacing.md },
  mtSm: { marginTop: spacing.sm },
  mtLg: { marginTop: spacing.lg },
  desc: { marginTop: spacing.xs, maxWidth: 320 },
  skeleton: { backgroundColor: colors.skeleton, borderRadius: radius.sm },
  skeletonList: { gap: spacing.md },
  skeletonCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
});
