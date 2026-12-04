import React, { forwardRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import { Eye, EyeOff, LucideIcon } from 'lucide-react-native';
import { Control, Controller, FieldPath, FieldValues } from 'react-hook-form';
import { colors, radius, spacing, typography } from '../../theme';
import { AppText } from './AppText';

export interface TextFieldProps extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
  icon?: LucideIcon;
  required?: boolean;
  /** Hiện bộ đếm ký tự khi có maxLength. */
  showCounter?: boolean;
}

export const TextField = forwardRef<TextInput, TextFieldProps>(function TextField(
  { label, error, hint, icon: Icon, required, secureTextEntry, multiline, showCounter, style, value, maxLength, ...rest },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(!!secureTextEntry);
  const borderColor = error ? colors.danger : focused ? colors.primary : colors.border;
  return (
    <View style={styles.wrapper}>
      {label ? (
        <AppText variant="captionStrong" secondary style={styles.label}>
          {label}
          {required ? <AppText variant="captionStrong" color={colors.danger}> *</AppText> : null}
        </AppText>
      ) : null}
      <View style={[styles.field, multiline && styles.fieldMultiline, { borderColor }, focused && styles.focused]}>
        {Icon ? <Icon size={18} color={focused ? colors.primary : colors.textMuted} style={styles.icon} /> : null}
        <TextInput
          ref={ref}
          placeholderTextColor={colors.textMuted}
          {...rest}
          value={value}
          maxLength={maxLength}
          multiline={multiline}
          secureTextEntry={hidden}
          accessibilityLabel={label ?? rest.placeholder}
          onFocus={e => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={e => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          style={[styles.input, multiline && styles.inputMultiline, style]}
          textAlignVertical={multiline ? 'top' : 'center'}
        />
        {secureTextEntry ? (
          <Pressable
            onPress={() => setHidden(h => !h)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Hiện mật khẩu' : 'Ẩn mật khẩu'}>
            {hidden ? <Eye size={18} color={colors.textMuted} /> : <EyeOff size={18} color={colors.textMuted} />}
          </Pressable>
        ) : null}
      </View>
      <View style={styles.footer}>
        {error ? (
          <AppText variant="caption" color={colors.danger} style={styles.flex}>
            {error}
          </AppText>
        ) : hint ? (
          <AppText variant="caption" muted style={styles.flex}>
            {hint}
          </AppText>
        ) : (
          <View style={styles.flex} />
        )}
        {showCounter && maxLength ? (
          <AppText variant="small" muted>
            {(value ?? '').length}/{maxLength}
          </AppText>
        ) : null}
      </View>
    </View>
  );
});

interface FormFieldProps<T extends FieldValues> extends Omit<TextFieldProps, 'value' | 'onChangeText'> {
  control: Control<T>;
  name: FieldPath<T>;
  /** Chuyển giá trị số ↔ chuỗi cho ô nhập số. */
  numeric?: boolean;
}

/** TextField gắn với React Hook Form. */
export function FormTextField<T extends FieldValues>({ control, name, numeric, ...props }: FormFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
        <TextField
          {...props}
          value={value === undefined || value === null ? '' : String(value)}
          onChangeText={text => onChange(numeric ? (text.trim() === '' ? undefined : text.replace(',', '.')) : text)}
          onBlur={onBlur}
          error={error?.message}
          keyboardType={numeric ? 'decimal-pad' : props.keyboardType}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing.sm },
  label: { marginBottom: spacing.xs + 2 },
  field: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  fieldMultiline: { alignItems: 'flex-start', paddingVertical: spacing.sm },
  focused: { backgroundColor: '#FBFCFF' },
  icon: { marginRight: spacing.sm },
  input: {
    flex: 1,
    ...typography.body,
    color: colors.text,
    paddingVertical: 10,
  },
  inputMultiline: { minHeight: 110, paddingTop: 4 },
  footer: { flexDirection: 'row', alignItems: 'center', minHeight: 18, marginTop: 4, gap: spacing.sm },
  flex: { flex: 1 },
});
