import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GraduationCap } from 'lucide-react-native';
import { AppText } from '../../components/ui/AppText';
import { colors, radius, shadow, spacing } from '../../theme';

/** Khung chung cho các màn hình đăng nhập/đăng ký: khối thương hiệu + thẻ form. */
export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
  compactHero,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  compactHero?: boolean;
}) {
  return (
    <View style={styles.root}>
      <View style={[styles.hero, compactHero && styles.heroCompact]}>
        <View style={[styles.circle, styles.circleA]} />
        <View style={[styles.circle, styles.circleB]} />
      </View>
      <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={[styles.brand, compactHero && styles.brandCompact]}>
              <View style={styles.logo}>
                <GraduationCap size={30} color={colors.primary} />
              </View>
              <AppText variant="h2" color={colors.textInverse}>
                STUDENT MANAGEMENT
              </AppText>
              <AppText variant="caption" color="#C9D6FF">
                Hệ thống quản lý học tập
              </AppText>
            </View>
            <View style={styles.card}>
              <AppText variant="h1">{title}</AppText>
              {subtitle ? (
                <AppText variant="caption" secondary style={styles.subtitle}>
                  {subtitle}
                </AppText>
              ) : null}
              <View style={styles.form}>{children}</View>
            </View>
            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  hero: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 300,
    backgroundColor: colors.navy,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    overflow: 'hidden',
  },
  heroCompact: { height: 240 },
  circle: { position: 'absolute', borderRadius: 999, backgroundColor: colors.primary, opacity: 0.35 },
  circleA: { width: 260, height: 260, top: -90, right: -70 },
  circleB: { width: 160, height: 160, bottom: -60, left: -40, opacity: 0.25 },
  scroll: { flexGrow: 1, padding: spacing.xl, paddingTop: spacing.xxl },
  brand: { alignItems: 'center', gap: spacing.xs, marginBottom: spacing.xxl, marginTop: spacing.md },
  brandCompact: { marginBottom: spacing.lg, marginTop: 0 },
  logo: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    ...shadow.raised,
  },
  subtitle: { marginTop: spacing.xs },
  form: { marginTop: spacing.xl, gap: spacing.xs },
  footer: { marginTop: spacing.xl, alignItems: 'center', gap: spacing.md },
});
