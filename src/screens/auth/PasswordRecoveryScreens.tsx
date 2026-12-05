import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CircleCheck, KeyRound, Lock, Mail, Send, TriangleAlert } from 'lucide-react-native';
import { authApi } from '../../api/auth';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { Callout } from '../../components/ui/Blocks';
import { FormTextField } from '../../components/ui/TextField';
import type { AuthScreenProps } from '../../navigation/types';
import { colors, spacing } from '../../theme';
import { errorMessage, toast } from '../../utils/toast';
import {
  extractResetToken,
  ForgotPasswordForm,
  forgotPasswordSchema,
  ResetPasswordForm,
  resetPasswordSchema,
} from '../../validators';
import { AuthLayout } from './AuthLayout';

export function ForgotPasswordScreen({ navigation }: AuthScreenProps<'ForgotPassword'>) {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ForgotPasswordForm>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: '' } });

  const onSubmit = handleSubmit(async ({ email }) => {
    setFormError(null);
    try {
      await authApi.forgotPassword(email.trim().toLowerCase());
      setSentTo(email.trim().toLowerCase());
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return (
    <AuthLayout
      title="Quên mật khẩu"
      subtitle="Nhập email tài khoản, hệ thống sẽ gửi liên kết đặt lại mật khẩu (hiệu lực 1 giờ)."
      compactHero>
      {sentTo ? (
        <View style={styles.done}>
          <CircleCheck size={44} color={colors.success} />
          <AppText align="center" secondary>
            Nếu <AppText variant="bodyStrong">{sentTo}</AppText> tồn tại trong hệ thống, liên kết đặt lại mật khẩu đã
            được gửi. Bạn có thể bấm liên kết trong email, hoặc sao chép liên kết đó và dán vào màn hình đặt lại mật
            khẩu trong ứng dụng.
          </AppText>
          <Button title="Tôi đã có liên kết / mã" icon={KeyRound} onPress={() => navigation.navigate('ResetPassword')} fullWidth />
          <Button title="Về đăng nhập" variant="ghost" onPress={() => navigation.navigate('Login')} />
        </View>
      ) : (
        <>
          {formError ? (
            <Callout tone="danger" icon={TriangleAlert}>
              {formError}
            </Callout>
          ) : null}
          <FormTextField
            control={control}
            name="email"
            label="Email"
            icon={Mail}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="ten.b23dccn001@stu.ptit.edu.vn"
            returnKeyType="send"
            onSubmitEditing={onSubmit}
          />
          <Button title="Gửi liên kết" icon={Send} onPress={onSubmit} loading={isSubmitting} size="lg" />
          <Button title="Tôi đã có liên kết / mã" variant="ghost" onPress={() => navigation.navigate('ResetPassword')} />
        </>
      )}
    </AuthLayout>
  );
}

export function ResetPasswordScreen({ navigation, route }: AuthScreenProps<'ResetPassword'>) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ResetPasswordForm>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token: route.params?.token ?? '', password: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(async values => {
    setFormError(null);
    try {
      await authApi.resetPassword(extractResetToken(values.token), values.password);
      toast.success('Đặt lại mật khẩu thành công', 'Hãy đăng nhập bằng mật khẩu mới.');
      navigation.navigate('Login');
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return (
    <AuthLayout
      title="Đặt lại mật khẩu"
      subtitle="Dán liên kết trong email (hoặc phần mã sau token=) rồi nhập mật khẩu mới."
      compactHero>
      {formError ? (
        <Callout tone="danger" icon={TriangleAlert}>
          {formError}
        </Callout>
      ) : null}
      <FormTextField
        control={control}
        name="token"
        label="Liên kết hoặc mã đặt lại"
        icon={KeyRound}
        placeholder="https://…/forgot-password?token=…"
        autoCapitalize="none"
        autoCorrect={false}
        multiline
        style={styles.tokenInput}
      />
      <FormTextField control={control} name="password" label="Mật khẩu mới" icon={Lock} secureTextEntry placeholder="Tối thiểu 6 ký tự" />
      <FormTextField
        control={control}
        name="confirmPassword"
        label="Nhập lại mật khẩu mới"
        icon={Lock}
        secureTextEntry
        placeholder="Nhập lại mật khẩu"
      />
      <Button title="Đặt lại mật khẩu" onPress={onSubmit} loading={isSubmitting} size="lg" />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  done: { alignItems: 'center', gap: spacing.md },
  tokenInput: { minHeight: 64 },
});
