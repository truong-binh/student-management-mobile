import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleHelp, Trash2, type LucideIcon } from 'lucide-react-native';
import { create } from 'zustand';
import { colors, radius, spacing } from '../../theme';
import { AppText } from './AppText';
import { Button } from './Button';

export interface SheetAction {
  label: string;
  icon?: LucideIcon;
  destructive?: boolean;
  onPress: () => void;
}

interface ActionSheetOptions {
  title: string;
  subtitle?: string;
  actions: SheetAction[];
}

interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  destructive?: boolean;
  icon?: LucideIcon;
  onConfirm: () => void;
}

const useDialogStore = create<{ sheet: ActionSheetOptions | null; confirm: ConfirmOptions | null }>(() => ({
  sheet: null,
  confirm: null,
}));

// Chờ Modal đang đóng biến mất hẳn rồi mới chạy tiếp: mở Modal mới chồng lên lúc đang đóng dễ bị kẹt trên Android.
const AFTER_CLOSE_MS = 260;

/** Thay cho Alert.alert của hệ thống: menu chọn thao tác và hộp xác nhận theo giao diện của app. */
export const dialog = {
  actions: (options: ActionSheetOptions) => useDialogStore.setState({ sheet: options }),
  confirm: (options: ConfirmOptions) => useDialogStore.setState({ confirm: options }),
};

/** Giữ nội dung lần mở gần nhất để hiệu ứng đóng không bị trống. */
function useLast<T>(value: T | null) {
  const [last, setLast] = useState(value);
  useEffect(() => {
    if (value) {
      setLast(value);
    }
  }, [value]);
  return value ?? last;
}

export function DialogHost() {
  const insets = useSafeAreaInsets();
  const sheet = useDialogStore(s => s.sheet);
  const confirm = useDialogStore(s => s.confirm);
  const shownSheet = useLast(sheet);
  const shownConfirm = useLast(confirm);

  const closeSheet = () => useDialogStore.setState({ sheet: null });
  const closeConfirm = () => useDialogStore.setState({ confirm: null });
  const pick = (action: SheetAction) => {
    closeSheet();
    setTimeout(action.onPress, AFTER_CLOSE_MS);
  };
  const accept = () => {
    const run = confirm?.onConfirm;
    closeConfirm();
    if (run) {
      setTimeout(run, AFTER_CLOSE_MS);
    }
  };

  const ConfirmIcon = shownConfirm?.icon ?? (shownConfirm?.destructive ? Trash2 : CircleHelp);
  const tone = shownConfirm?.destructive
    ? { fg: colors.danger, bg: colors.dangerSoft }
    : { fg: colors.primary, bg: colors.primarySoft };

  return (
    <>
      <Modal visible={!!sheet} transparent animationType="slide" onRequestClose={closeSheet} statusBarTranslucent>
        <Pressable style={styles.backdrop} onPress={closeSheet} accessibilityLabel="Đóng" />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
          <View style={styles.handle} />
          <View style={styles.sheetHeader}>
            <AppText variant="h3" numberOfLines={2}>
              {shownSheet?.title}
            </AppText>
            {shownSheet?.subtitle ? (
              <AppText variant="caption" secondary>
                {shownSheet.subtitle}
              </AppText>
            ) : null}
          </View>
          <View style={styles.list}>
            {shownSheet?.actions.map(action => {
              const Icon = action.icon;
              const fg = action.destructive ? colors.danger : colors.primary;
              return (
                <Pressable
                  key={action.label}
                  onPress={() => pick(action)}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
                  {Icon ? (
                    <View style={[styles.rowIcon, { backgroundColor: action.destructive ? colors.dangerSoft : colors.primarySoft }]}>
                      <Icon size={18} color={fg} />
                    </View>
                  ) : null}
                  <AppText variant="bodyStrong" color={action.destructive ? colors.danger : colors.text} style={styles.flex} numberOfLines={1}>
                    {action.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.sheetFooter}>
            <Button title="Hủy" variant="outline" onPress={closeSheet} fullWidth />
          </View>
        </View>
      </Modal>

      <Modal visible={!!confirm} transparent animationType="fade" onRequestClose={closeConfirm} statusBarTranslucent>
        <View style={styles.center}>
          <Pressable style={styles.backdrop} onPress={closeConfirm} accessibilityLabel="Đóng" />
          <View style={styles.card} accessibilityRole="alert">
            <View style={[styles.cardIcon, { backgroundColor: tone.bg }]}>
              <ConfirmIcon size={24} color={tone.fg} />
            </View>
            <AppText variant="h3" align="center">
              {shownConfirm?.title}
            </AppText>
            {shownConfirm?.message ? (
              <AppText align="center" secondary>
                {shownConfirm.message}
              </AppText>
            ) : null}
            <View style={styles.cardActions}>
              <Button title="Hủy" variant="outline" onPress={closeConfirm} style={styles.flex} />
              <Button
                title={shownConfirm?.confirmLabel ?? (shownConfirm?.destructive ? 'Xóa' : 'Đồng ý')}
                variant={shownConfirm?.destructive ? 'danger' : 'primary'}
                onPress={accept}
                style={styles.flex}
              />
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.overlay },
  sheet: {
    marginTop: 'auto',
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
  sheetHeader: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.sm, gap: 2 },
  list: { paddingHorizontal: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 52,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
  },
  rowPressed: { backgroundColor: colors.surfaceMuted },
  rowIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  sheetFooter: { paddingHorizontal: spacing.xl, paddingTop: spacing.md },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  cardIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  cardActions: { flexDirection: 'row', gap: spacing.sm, alignSelf: 'stretch', marginTop: spacing.md },
});
