import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { CalendarDays } from 'lucide-react-native';
import { colors, radius, spacing } from '../theme';
import { dayjs } from '../utils/date';
import { AppText } from './ui/AppText';
import { Button } from './ui/Button';
import { Sheet } from './ui/Sheet';

/** Chọn ngày + giờ (Android: 2 hộp thoại liên tiếp; iOS: bánh xe trong bottom sheet). */
export function DateTimeField({
  label,
  value,
  onChange,
  error,
  minimumDate,
  required,
}: {
  label: string;
  value: Date | null;
  onChange: (date: Date) => void;
  error?: string;
  minimumDate?: Date;
  required?: boolean;
}) {
  const [iosOpen, setIosOpen] = useState(false);
  const [draft, setDraft] = useState<Date>(value ?? new Date());

  const open = () => {
    const initial = value ?? dayjs().add(1, 'day').hour(23).minute(59).second(0).toDate();
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: initial,
        mode: 'date',
        minimumDate,
        onChange: (event, date) => {
          if (event.type !== 'set' || !date) {
            return;
          }
          DateTimePickerAndroid.open({
            value: date,
            mode: 'time',
            is24Hour: true,
            onChange: (timeEvent, time) => {
              if (timeEvent.type !== 'set' || !time) {
                return;
              }
              const merged = dayjs(date).hour(time.getHours()).minute(time.getMinutes()).second(0).millisecond(0);
              onChange(merged.toDate());
            },
          });
        },
      });
    } else {
      setDraft(initial);
      setIosOpen(true);
    }
  };

  return (
    <View style={styles.wrapper}>
      <AppText variant="captionStrong" secondary style={styles.label}>
        {label}
        {required ? <AppText variant="captionStrong" color={colors.danger}> *</AppText> : null}
      </AppText>
      <Pressable
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ? dayjs(value).format('HH:mm DD/MM/YYYY') : 'chưa chọn'}`}
        style={[styles.field, { borderColor: error ? colors.danger : colors.border }]}>
        <CalendarDays size={18} color={colors.textMuted} />
        <AppText color={value ? colors.text : colors.textMuted} style={styles.flex}>
          {value ? dayjs(value).format('HH:mm - dddd, DD/MM/YYYY') : 'Chọn ngày và giờ'}
        </AppText>
      </Pressable>
      {error ? (
        <AppText variant="caption" color={colors.danger} style={styles.error}>
          {error}
        </AppText>
      ) : null}
      {Platform.OS === 'ios' ? (
        <Sheet
          visible={iosOpen}
          onClose={() => setIosOpen(false)}
          title={label}
          footer={
            <Button
              title="Xong"
              fullWidth
              style={styles.flex}
              onPress={() => {
                onChange(dayjs(draft).second(0).millisecond(0).toDate());
                setIosOpen(false);
              }}
            />
          }>
          <DateTimePicker
            value={draft}
            mode="datetime"
            display="spinner"
            locale="vi-VN"
            minimumDate={minimumDate}
            onChange={(_, date) => date && setDraft(date)}
          />
        </Sheet>
      ) : null}
    </View>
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
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  flex: { flex: 1 },
  error: { marginTop: 4 },
});
