/* eslint-disable no-bitwise -- hash tên ra màu nền */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { initials } from '../../utils/entity';
import { AppText } from './AppText';

const PALETTE = ['#2453D6', '#7C3AED', '#0891B2', '#16A34A', '#EA580C', '#DB2777', '#4F46E5'];

function hash(text: string) {
  let h = 0;
  for (let i = 0; i < text.length; i++) {
    h = (h * 31 + text.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function Avatar({ name, size = 40 }: { name?: string | null; size?: number }) {
  const bg = PALETTE[hash(name ?? '?') % PALETTE.length];
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: bg }]}>
      <AppText color="#FFFFFF" style={[styles.text, { fontSize: size * 0.38, lineHeight: size * 0.46 }]}>
        {initials(name)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', justifyContent: 'center' },
  text: { fontWeight: '700' },
});
