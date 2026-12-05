import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CircleCheck, IdCard, Lock, Mail, School, TriangleAlert, User, UserPlus } from 'lucide-react-native';
import { authApi } from '../../api/auth';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { Callout } from '../../components/ui/Blocks';
import { FormTextField } from '../../components/ui/TextField';
import type { AuthScreenProps } from '../../navigation/types';
import { colors, spacing } from '../../theme';
import { errorMessage } from '../../utils/toast';
import { parseUserCode, RegisterForm, registerSchema } from '../../validators';
import { AuthLayout } from './AuthLayout';

export function RegisterScreen({ navigation }: AuthScreenProps<'Register'>) {
  const [formError, setFormError] = useState<string | null>(null);
  const [doneEmail, setDoneEmail] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', userCode: '', email: '', className: '', password: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(async values => {
    setFormError(null);
    const userCode = values.userCode.trim().toUpperCase();
    const parsed = parseUserCode(userCode);
    try {
      await authApi.register({
        userCode,
        userCodeYear: `20${parsed?.year ?? ''}`,
        email: values.email.trim().toLowerCase(),
        password: values.password,
        fullName: values.fullName.trim(),
        className: values.className?.trim() || undefined,
      });
      setDoneEmail(values.email.trim().toLowerCase());
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  if (doneEmail) {
    return (
      <AuthLayout title="Kiểm tra email của bạn" compactHero>
        <View style={styles.done}>
          <CircleCheck size={48} color={colors.success} />
          <AppText align="center" secondary>
            Đăng ký thành công. Hệ thống đã gửi liên kết xác thực tới{' '}
            <AppText variant="bodyStrong">{doneEmail}</AppText>. Mở email và bấm "Xác thực tài khoản" (liên kết có hiệu
            lực 24 giờ), sau đó quay lại đăng nhập.
          </AppText>
        </View>
        <Button title="Về trang đăng nhập" onPress={() => navigation.navigate('Login')} size="lg" />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Đăng ký sinh viên"
      subtitle="Dùng email PTIT (@stu.ptit.edu.vn) khớp với mã sinh viên."
      compactHero
      footer={
        <View style={styles.inline}>
          <AppText variant="caption" secondary>
            Đã có tài khoản?
          </AppText>
          <Pressable onPress={() => navigation.navigate('Login')} hitSlop={8} accessibilityRole="link">
            <AppText variant="captionStrong" color={colors.primary}>
              Đăng nhập
            </AppText>
          </Pressable>
        </View>
      }>
      {formError ? (
        <Callout tone="danger" icon={TriangleAlert} title="Đăng ký thất bại">
          {formError}
        </Callout>
      ) : null}
      <FormTextField control={control} name="fullName" label="Họ và tên" required icon={User} placeholder="Nguyễn Văn A" />
      <FormTextField
        control={control}
        name="userCode"
        label="Mã sinh viên"
        required
        icon={IdCard}
        placeholder="B23DCCN001"
        autoCapitalize="characters"
        autoCorrect={false}
      />
      <FormTextField
        control={control}
        name="email"
        label="Email PTIT"
        required
        icon={Mail}
        placeholder="ten.b23dccn001@stu.ptit.edu.vn"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <FormTextField control={control} name="className" label="Lớp hành chính" icon={School} placeholder="D23CQCN01-B" />
      <FormTextField
        control={control}
        name="password"
        label="Mật khẩu"
        required
        icon={Lock}
        secureTextEntry
        placeholder="Tối thiểu 6 ký tự"
      />
      <FormTextField
        control={control}
        name="confirmPassword"
        label="Nhập lại mật khẩu"
        required
        icon={Lock}
        secureTextEntry
        placeholder="Nhập lại mật khẩu"
      />
      <View style={styles.gap} />
      <Button title="Tạo tài khoản" icon={UserPlus} onPress={onSubmit} loading={isSubmitting} size="lg" />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  inline: { flexDirection: 'row', gap: spacing.xs, alignItems: 'center' },
  done: { alignItems: 'center', gap: spacing.lg, marginBottom: spacing.xl },
  gap: { height: spacing.sm },
});
