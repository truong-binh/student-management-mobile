import React from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '../../components/ui/AppText';
import { PtitLogo } from '../../components/ui/Brand';
import { spacing } from '../../theme';

/** Khung chung cho các màn hình đăng nhập/đăng ký, theo giao diện bản Web: nền trắng, logo PTIT ở trên. */
export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
  compactHero,
  onLogoLongPress,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  compactHero?: boolean;
  /** Lối vào ẩn (nhấn giữ logo), VD mở màn Cấu hình máy chủ. */
  onLogoLongPress?: () => void;
}) {
  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <Pressable
            onLongPress={onLogoLongPress}
            disabled={!onLogoLongPress}
            delayLongPress={800}
            accessible={false}
            style={[styles.brand, compactHero && styles.brandCompact]}>
            <PtitLogo height={compactHero ? 64 : 88} />
          </Pressable>
          <AppText variant="display" style={styles.title}>
            {title}
          </AppText>
          {subtitle ? (
            <AppText variant="caption" secondary style={styles.subtitle}>
              {subtitle}
            </AppText>
          ) : null}
          <View style={styles.form}>{children}</View>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: spacing.xxl, paddingTop: spacing.xxxl, paddingBottom: spacing.xxl },
  brand: { alignItems: 'center', marginBottom: spacing.xl },
  brandCompact: { marginBottom: spacing.lg },
  title: { textAlign: 'center', color: '#1A1A1A', fontSize: 22, lineHeight: 28 },
  subtitle: { textAlign: 'center', marginTop: spacing.sm },
  form: { marginTop: spacing.xxl, gap: spacing.xs },
  footer: { marginTop: spacing.xxl, alignItems: 'center', gap: spacing.md },
});
