import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ToastConfig, ToastConfigParams } from 'react-native-toast-message';
import { CircleCheck, CircleX, Info } from 'lucide-react-native';
import { colors, radius, shadow, spacing } from '../theme';
import { AppText } from './ui/AppText';

function ToastCard({ text1, text2, color, Icon }: ToastConfigParams<unknown> & { color: string; Icon: typeof Info }) {
  return (
    <View style={[styles.card, { borderLeftColor: color }]} accessibilityLiveRegion="polite" accessibilityRole="alert">
      <Icon size={20} color={color} />
      <View style={styles.flex}>
        {text1 ? <AppText variant="bodyStrong">{text1}</AppText> : null}
        {text2 ? (
          <AppText variant="caption" secondary numberOfLines={4}>
            {text2}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

export const toastConfig: ToastConfig = {
  success: props => <ToastCard {...props} color={colors.success} Icon={CircleCheck} />,
  error: props => <ToastCard {...props} color={colors.danger} Icon={CircleX} />,
  info: props => <ToastCard {...props} color={colors.info} Icon={Info} />,
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: {
    width: '92%',
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
    padding: spacing.md + 2,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderLeftWidth: 4,
    ...shadow.raised,
  },
});
