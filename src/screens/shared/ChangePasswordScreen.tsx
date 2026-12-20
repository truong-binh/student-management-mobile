import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigation } from '@react-navigation/native';
import { KeyRound, Lock, ShieldCheck } from 'lucide-react-native';
import { authApi } from '../../api/auth';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Screen } from '../../components/ui/Layout';
import { FormTextField } from '../../components/ui/TextField';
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

