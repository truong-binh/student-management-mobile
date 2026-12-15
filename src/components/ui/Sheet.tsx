import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import Toast from 'react-native-toast-message';
import { toastConfig } from '../ToastConfig';
import { colors, radius, spacing } from '../../theme';
import { AppText } from './AppText';
import { IconButton } from './Layout';

export interface SheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Không cho đóng khi đang gửi dữ liệu. */
  dismissable?: boolean;
}

/** Bottom sheet dạng Modal, tự né bàn phím, tôn trọng Safe Area và nút Back của Android. */
export function Sheet({ visible, onClose, title, subtitle, children, footer, dismissable = true }: SheetProps) {
  const insets = useSafeAreaInsets();
  const close = () => {
    if (dismissable) {
      onClose();
    }
  };
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close} statusBarTranslucent>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable style={styles.backdrop} onPress={close} accessibilityLabel="Đóng" />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.flex}>
              <AppText variant="h2">{title}</AppText>
              {subtitle ? (
                <AppText variant="caption" secondary>
                  {subtitle}
                </AppText>
              ) : null}
            </View>
            <IconButton icon={X} onPress={close} label="Đóng" color={colors.textSecondary} disabled={!dismissable} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body} bounces={false}>
            {children}
          </ScrollView>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
      {/* Modal native nằm trên cây gốc: cần Toast riêng để lỗi/thành công khi sheet đang mở vẫn hiển thị. */}
      <Toast config={toastConfig} topOffset={56} />
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.overlay },
  sheet: {
    marginTop: 'auto',
    maxHeight: '90%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginTop: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: spacing.xl,
    paddingRight: spacing.sm,
    paddingTop: spacing.sm,
  },
  body: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.md, gap: spacing.sm },
  // Cột để nút fullWidth (alignSelf: stretch) giãn hết chiều ngang
  footer: { gap: spacing.sm, paddingHorizontal: spacing.xl, paddingTop: spacing.sm },
});
