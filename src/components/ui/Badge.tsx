import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { radius, spacing, Tone, toneColors } from '../../theme';
import { AppText } from './AppText';

export interface BadgeProps {
  label: string;
  tone?: Tone;
  icon?: LucideIcon;
  solid?: boolean;
}

export function Badge({ label, tone = 'neutral', icon: Icon, solid }: BadgeProps) {
  const palette = toneColors[tone];
  const fg = solid ? '#FFFFFF' : palette.fg;
  return (
    <View style={[styles.badge, { backgroundColor: solid ? palette.fg : palette.bg }]}>
      {Icon ? <Icon size={12} color={fg} strokeWidth={2.4} /> : null}
      <AppText variant="small" color={fg} numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

export function CountDot({ count }: { count: number }) {
  if (count <= 0) {
    return null;
  }
  return (
    <View style={styles.dot}>
      <AppText variant="small" color="#FFFFFF" style={styles.dotText}>
        {count > 99 ? '99+' : count}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  dot: {
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotText: { fontSize: 10, lineHeight: 12, fontWeight: '700' },
});
