import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewProps, ViewStyle } from 'react-native';
import { colors, radius, shadow, spacing } from '../../theme';

export interface CardProps extends ViewProps {
  onPress?: () => void;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  flat?: boolean;
}

export function Card({ onPress, padded = true, style, children, flat, accessibilityLabel, ...rest }: CardProps) {
  const content = [styles.card, padded && styles.padded, !flat && shadow.card, flat && styles.flat, style];
  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [...content, pressed && styles.pressed]}
        {...rest}>
        {children}
      </Pressable>
    );
  }
  return (
    <View style={content} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  padded: { padding: spacing.lg },
  flat: { borderWidth: 1 },
  pressed: { opacity: 0.92, transform: [{ scale: 0.995 }] },
});
