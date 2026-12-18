import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { TriangleAlert } from 'lucide-react-native';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { Callout } from '../../components/ui/Blocks';
import { FormTextField } from '../../components/ui/TextField';
import type { AuthScreenProps } from '../../navigation/types';
import { useAuthStore } from '../../store/authStore';
import { colors, spacing } from '../../theme';
import { errorMessage } from '../../utils/toast';
import { LoginForm, loginSchema } from '../../validators';
import { AuthLayout } from './AuthLayout';

/** Ảnh minh họa giống khung bên phải trang đăng nhập bản Web. */
const ILLUSTRATION = require('../../assets/images/login-illustration.jpg');
const ILLUSTRATION_RATIO = 944 / 955;

export function LoginScreen({ navigation }: AuthScreenProps<'Login'>) {
  const signIn = useAuthStore(s => s.signIn);
  const signOutReason = useAuthStore(s => s.signOutReason);
  const clearReason = useAuthStore(s => s.clearSignOutReason);
  const [formError, setFormError] = useState<string | null>(null);
  // Ảnh co theo bề ngang màn hình (trừ lề 2 bên của AuthLayout), không phóng to/cắt.
  const { width: windowWidth } = useWindowDimensions();
  const illustrationWidth = Math.min(windowWidth - spacing.xxl * 2, 480);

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
      title="Đăng nhập vào tài khoản của bạn"
      onLogoLongPress={() => navigation.navigate('ServerSettings')}
      footer={
        <>
          <View style={styles.inline}>
            <AppText variant="caption" secondary>
              Bạn chưa có tài khoản?
            </AppText>
            <Pressable onPress={() => navigation.navigate('Register')} hitSlop={8} accessibilityRole="link">
              <AppText variant="captionStrong" color={colors.text}>
                Tạo tài khoản
              </AppText>
            </Pressable>
          </View>
          <Image
            source={ILLUSTRATION}
            style={[
              styles.illustration,
              { width: illustrationWidth, height: Math.round(illustrationWidth * ILLUSTRATION_RATIO) },
            ]}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
            accessible={false}
          />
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
        label="Địa chỉ email"
        placeholder="abcd@stu.ptit.edu.vn"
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
        placeholder="Nhập mật khẩu của bạn"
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
        <AppText variant="caption" secondary>
          Quên mật khẩu?
        </AppText>
      </Pressable>
      <Button title="Đăng nhập" onPress={onSubmit} loading={isSubmitting} size="lg" testID="login-submit" />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  inline: { flexDirection: 'row', gap: spacing.xs, alignItems: 'center' },
  forgot: { alignSelf: 'flex-end', marginBottom: spacing.lg, marginTop: -spacing.xs },
  gap: { height: spacing.xs },
  illustration: { borderRadius: 16, marginTop: spacing.sm },
});
