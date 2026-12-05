import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, LogIn, Mail, Server, TriangleAlert } from 'lucide-react-native';
import { useFocusEffect } from '@react-navigation/native';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { Callout } from '../../components/ui/Blocks';
import { FormTextField } from '../../components/ui/TextField';
import { getApiBaseUrl } from '../../config/serverConfig';
import type { AuthScreenProps } from '../../navigation/types';
import { useAuthStore } from '../../store/authStore';
import { colors, spacing } from '../../theme';
import { errorMessage } from '../../utils/toast';
import { LoginForm, loginSchema } from '../../validators';
import { AuthLayout } from './AuthLayout';

export function LoginScreen({ navigation }: AuthScreenProps<'Login'>) {
  const signIn = useAuthStore(s => s.signIn);
  const signOutReason = useAuthStore(s => s.signOutReason);
  const clearReason = useAuthStore(s => s.clearSignOutReason);
  const [formError, setFormError] = useState<string | null>(null);
  const [apiUrl, setApiUrl] = useState(getApiBaseUrl());

  useFocusEffect(
    React.useCallback(() => {
      setApiUrl(getApiBaseUrl());
    }, []),
  );

  useEffect(() => () => clearReason(), [clearReason]);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });

  const onSubmit = handleSubmit(async values => {
    setFormError(null);
    clearReason();
    try {
      await signIn(values);
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return (
    <AuthLayout
      title="Đăng nhập"
      subtitle="Dùng email và mật khẩu tài khoản của bạn trên hệ thống."
      footer={
        <>
          <View style={styles.inline}>
            <AppText variant="caption" secondary>
              Chưa có tài khoản sinh viên?
            </AppText>
            <Pressable onPress={() => navigation.navigate('Register')} hitSlop={8} accessibilityRole="link">
              <AppText variant="captionStrong" color={colors.primary}>
                Đăng ký ngay
              </AppText>
            </Pressable>
          </View>
          <Pressable
            onPress={() => navigation.navigate('ServerSettings')}
            style={styles.server}
            accessibilityRole="button"
            accessibilityLabel="Cấu hình máy chủ">
            <Server size={14} color={colors.textMuted} />
            <AppText variant="small" muted numberOfLines={1}>
              {apiUrl ? `Máy chủ: ${apiUrl}` : 'Chưa cấu hình máy chủ — chạm để thiết lập'}
            </AppText>
          </Pressable>
        </>
      }>
      {signOutReason ? <Callout tone="warning" icon={TriangleAlert}>{signOutReason}</Callout> : null}
      {formError ? (
        <Callout tone="danger" icon={TriangleAlert} title="Đăng nhập thất bại">
          {formError}
        </Callout>
      ) : null}
      <View style={styles.gap} />
      <FormTextField
        control={control}
        name="email"
        label="Email"
        placeholder="ten.b23dccn001@stu.ptit.edu.vn"
        icon={Mail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        testID="login-email"
      />
      <FormTextField
        control={control}
        name="password"
        label="Mật khẩu"
        placeholder="Nhập mật khẩu"
        icon={Lock}
        secureTextEntry
        autoComplete="password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={onSubmit}
        testID="login-password"
      />
      <Pressable
        onPress={() => navigation.navigate('ForgotPassword')}
        style={styles.forgot}
        hitSlop={8}
        accessibilityRole="link">
        <AppText variant="captionStrong" color={colors.primary}>
          Quên mật khẩu?
        </AppText>
      </Pressable>
      <Button title="Đăng nhập" icon={LogIn} onPress={onSubmit} loading={isSubmitting} size="lg" testID="login-submit" />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  inline: { flexDirection: 'row', gap: spacing.xs, alignItems: 'center' },
  forgot: { alignSelf: 'flex-end', marginBottom: spacing.lg, marginTop: -spacing.xs },
  server: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.md, maxWidth: '100%' },
  gap: { height: spacing.xs },
});
