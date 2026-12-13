import React from 'react';
import { StyleSheet } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigation } from '@react-navigation/native';
import { KeyRound, Lock, ShieldCheck } from 'lucide-react-native';
import { authApi } from '../../api/auth';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Screen } from '../../components/ui/Layout';
import { FormTextField } from '../../components/ui/TextField';
import { spacing } from '../../theme';
import { toast } from '../../utils/toast';
import { ChangePasswordForm, changePasswordSchema } from '../../validators';

export function ChangePasswordScreen() {
  const navigation = useNavigation();
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ChangePasswordForm>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { oldPassword: '', newPassword: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(async values => {
    try {
      await authApi.changePassword(values.oldPassword, values.newPassword);
      toast.success('Đổi mật khẩu thành công');
      navigation.goBack();
    } catch (error) {
      toast.error(error, 'Đổi mật khẩu thất bại');
    }
  });

  return (
    <Screen keyboard>
      <Card>
        <AppText variant="caption" secondary style={styles.hint}>
          Mật khẩu mới cần tối thiểu 6 ký tự. Sau khi đổi, phiên hiện tại vẫn giữ nguyên.
        </AppText>
        <FormTextField
          control={control}
          name="oldPassword"
          label="Mật khẩu hiện tại"
          icon={Lock}
          secureTextEntry
          required
        />
        <FormTextField control={control} name="newPassword" label="Mật khẩu mới" icon={KeyRound} secureTextEntry required />
        <FormTextField
          control={control}
          name="confirmPassword"
          label="Nhập lại mật khẩu mới"
          icon={KeyRound}
          secureTextEntry
          required
        />
        <Button title="Cập nhật mật khẩu" icon={ShieldCheck} onPress={onSubmit} loading={isSubmitting} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hint: { marginBottom: spacing.lg },
});
