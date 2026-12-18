import React from 'react';
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { colors, radius, spacing, TOUCH_MIN } from '../../theme';
import { AppText } from './AppText';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'dangerOutline';
type Size = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  accessibilityHint?: string;
}

const VARIANTS: Record<Variant, { bg: string; fg: string; border: string; pressed: string }> = {
  primary: { bg: colors.primary, fg: colors.textInverse, border: colors.primary, pressed: colors.primaryDark },
  secondary: { bg: colors.primarySoft, fg: colors.primary, border: colors.primarySoft, pressed: colors.primaryTint },
  outline: { bg: colors.surface, fg: colors.text, border: colors.border, pressed: colors.surfaceMuted },
  ghost: { bg: 'transparent', fg: colors.primary, border: 'transparent', pressed: colors.primarySoft },
  danger: { bg: colors.danger, fg: colors.textInverse, border: colors.danger, pressed: '#B91C1C' },
  dangerOutline: { bg: colors.surface, fg: colors.danger, border: '#F5C2C2', pressed: colors.dangerSoft },
};

const SIZES: Record<Size, { height: number; paddingH: number; icon: number }> = {
  sm: { height: 36, paddingH: spacing.md, icon: 16 },
  md: { height: TOUCH_MIN + 2, paddingH: spacing.lg, icon: 18 },
  lg: { height: 52, paddingH: spacing.xl, icon: 20 },
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  loading,
  disabled,
  fullWidth,
  style,
  testID,
  accessibilityHint,
}: ButtonProps) {
  const palette = VARIANTS[variant];
  const dims = SIZES[size];
  const isDisabled = disabled || loading;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      onPress={onPress}
      disabled={isDisabled}
      hitSlop={size === 'sm' ? 6 : 0}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: dims.height,
          paddingHorizontal: dims.paddingH,
          backgroundColor: pressed ? palette.pressed : palette.bg,
          borderColor: palette.border,
        },
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <View style={styles.content}>
          {Icon ? <Icon size={dims.icon} color={palette.fg} strokeWidth={2.2} /> : null}
          <AppText variant={size === 'sm' ? 'captionStrong' : 'bodyStrong'} color={palette.fg} numberOfLines={1}>
            {title}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  fullWidth: { alignSelf: 'stretch' },
  disabled: { opacity: 0.55 },
});
