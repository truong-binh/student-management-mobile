import React from 'react';
import { StyleSheet, Text, TextProps } from 'react-native';
import { colors, typography, TypographyVariant } from '../../theme';

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: string;
  align?: 'left' | 'center' | 'right';
  muted?: boolean;
  secondary?: boolean;
}

export function AppText({
  variant = 'body',
  color,
  align,
  muted,
  secondary,
  style,
  ...rest
}: AppTextProps) {
  const resolvedColor = color ?? (muted ? colors.textMuted : secondary ? colors.textSecondary : colors.text);
  return (
    <Text
      maxFontSizeMultiplier={1.4}
      {...rest}
      style={[styles.base, typography[variant], { color: resolvedColor }, align && { textAlign: align }, style]}
    />
  );
}

const styles = StyleSheet.create({
  base: { includeFontPadding: false },
});
