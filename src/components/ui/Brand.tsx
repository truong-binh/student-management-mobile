import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { colors, spacing } from '../../theme';
import { AppText } from './AppText';

const LOGO = require('../../assets/images/ptit-logo.png');
/** Ảnh nền dựng từ `bg-dashboard.png` của bản Web (bản dọc cho điện thoại). */
const BACKGROUND = require('../../assets/images/app-background.jpg');
/** Tỉ lệ rộng/cao của logo PTIT gốc (2048 × 2591). */
const LOGO_RATIO = 2048 / 2591;

/** Logo PTIT, giữ nguyên tỉ lệ theo chiều cao truyền vào. */
export function PtitLogo({ height = 80 }: { height?: number }) {
  return (
    <Image
      source={LOGO}
      style={{ height, width: Math.round(height * LOGO_RATIO) }}
      resizeMode="contain"
      accessibilityRole="image"
      accessibilityLabel="Logo PTIT"
    />
  );
}

/** Khung nền cho mỗi màn hình: ảnh nền bản Web, để mờ để nội dung vẫn dễ đọc. */
export function BackgroundLayout({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.bgRoot}>
      <Image source={BACKGROUND} style={styles.bgImage} resizeMode="cover" accessible={false} />
      {children}
    </View>
  );
}

/** Dùng cho prop `screenLayout` của navigator. */
export function renderWithBackground({ children }: { children: React.ReactElement }) {
  return <BackgroundLayout>{children}</BackgroundLayout>;
}

/** Logo + chữ "EDU PTIT" như thanh bên của bản Web. */
export function BrandBar() {
  return (
    <View style={styles.bar}>
      <PtitLogo height={30} />
      <AppText variant="h3" color={colors.primary} style={styles.text}>
        EDU PTIT
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  bgRoot: { flex: 1, backgroundColor: colors.background },
  bgImage: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%', opacity: 0.6 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  text: { letterSpacing: 0.5, fontWeight: '800' },
});
