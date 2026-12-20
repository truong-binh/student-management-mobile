import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Download, FileText, Paperclip, Trash2, X } from 'lucide-react-native';
import type { AppStackParamList } from '../navigation/types';
import { openExternalUrl, pickFiles, PickKind } from '../services/files';
import { colors, radius, spacing, toneColors } from '../theme';
import type { PickedFile, SubmissionFile } from '../types/models';
import { decodeFileName, FileRule, fileNameFromUrl, fileTone, formatBytes, validateFiles } from '../utils/file';
import { toast } from '../utils/toast';
import { AppText } from './ui/AppText';
import { Button } from './ui/Button';

/** Ô file: icon theo đuôi, tên, dung lượng; bấm để xem trước trong app, nút tải để tải về. */
export function FileTile({
  name,
  url,
  meta,
  onRemove,
  onOptions,
}: {
  name: string;
  url?: string;
  meta?: string;
  onRemove?: () => void;
  onOptions?: () => void;
}) {
  const displayName = decodeFileName(name) || fileNameFromUrl(url) || 'Tệp đính kèm';
  const { tone, label } = fileTone(displayName.includes('.') ? displayName : fileNameFromUrl(url));
  const palette = toneColors[tone];
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const previewName = displayName.includes('.') ? displayName : fileNameFromUrl(url) || displayName;
  // Như Web: xem trước trong modal, tải về là nút riêng
  const open = () => {
    if (url) {
      navigation.navigate('FilePreview', { url, name: previewName });
    }
  };
  const download = () => {
    if (url) {
      openExternalUrl(url).catch(error => toast.error(error, 'Không mở được file'));
    }
  };
  return (
    <Pressable
      onPress={url ? open : undefined}
      onLongPress={onOptions}
      accessibilityRole={url ? 'button' : undefined}
      accessibilityLabel={`Tệp ${displayName}`}
      accessibilityHint={url ? 'Xem trước trong ứng dụng' : undefined}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
      <View style={[styles.ext, { backgroundColor: palette.bg }]}>
        <AppText variant="small" color={palette.fg} style={styles.extText}>
          {label.slice(0, 4)}
        </AppText>
      </View>
      <View style={styles.flex}>
        <AppText variant="bodyStrong" numberOfLines={2}>
          {displayName}
        </AppText>
        {meta ? (
          <AppText variant="caption" secondary numberOfLines={1}>
            {meta}
          </AppText>
        ) : null}
      </View>
      {url && !onRemove ? (
        <Pressable onPress={download} hitSlop={12} accessibilityRole="button" accessibilityLabel={`Tải ${displayName}`}>
          <Download size={18} color={colors.primary} />
        </Pressable>
      ) : null}
      {onOptions ? (
        <Pressable onPress={onOptions} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Tùy chọn ${displayName}`}>
          <Trash2 size={18} color={colors.danger} />
        </Pressable>
      ) : null}
      {onRemove ? (
        <Pressable onPress={onRemove} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Bỏ chọn ${displayName}`}>
          <X size={18} color={colors.textMuted} />
        </Pressable>
      ) : null}
    </Pressable>
  );
}

/** Danh sách file của bài nộp (ưu tiên `files[]`, dự phòng `fileUrl` cũ). */
export function SubmissionFiles({ files, fileUrl, fileName }: { files?: SubmissionFile[]; fileUrl?: string; fileName?: string }) {
  const list: SubmissionFile[] = files && files.length ? files : fileUrl ? [{ fileUrl, fileName }] : [];
  if (!list.length) {
    return (
      <AppText variant="caption" muted>
        Không có tệp đính kèm.
      </AppText>
    );
  }
  return (
    <View style={styles.list}>
      {list.map((file, index) => (
        <FileTile key={file.fileUrl + index} name={file.fileName || fileNameFromUrl(file.fileUrl)} url={file.fileUrl} />
      ))}
    </View>
  );
}

/** Trường chọn file có kiểm tra định dạng/dung lượng/số lượng theo quy tắc backend. */
export function FilePickerField({
  files,
  onChange,
  rule,
  multiple,
  kind = 'any',
  label = 'Chọn tệp',
  disabled,
  helper,
}: {
  files: PickedFile[];
  onChange: (files: PickedFile[]) => void;
  rule: FileRule;
  multiple?: boolean;
  kind?: PickKind;
  label?: string;
  disabled?: boolean;
  helper?: string;
}) {
  const choose = async () => {
    try {
      const picked = await pickFiles({ multiple, kind });
      if (!picked.length) {
        return;
      }
      const next = multiple ? [...files, ...picked] : picked.slice(0, 1);
      const error = validateFiles(multiple ? picked : next, rule, multiple ? files.length : 0);
      if (error) {
        toast.error(error, 'Tệp không hợp lệ');
        return;
      }
      onChange(next);
    } catch (error) {
      toast.error(error, 'Không chọn được tệp');
    }
  };

  return (
    <View style={styles.list}>
      {files.map((file, index) => (
        <FileTile
          key={file.uri + index}
          name={file.name}
          meta={formatBytes(file.size)}
          onRemove={disabled ? undefined : () => onChange(files.filter((_, i) => i !== index))}
        />
      ))}
      {(multiple || files.length === 0) && (!rule.maxCount || files.length < rule.maxCount) ? (
        <Pressable
          onPress={disabled ? undefined : choose}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={label}
          style={({ pressed }) => [styles.dropzone, pressed && styles.pressed, disabled && styles.disabled]}>
          <View style={styles.dropIcon}>
            <Paperclip size={20} color={colors.primary} />
          </View>
          <View style={styles.flex}>
            <AppText variant="bodyStrong" color={colors.primary}>
              {label}
            </AppText>
            <AppText variant="caption" secondary>
              {helper ??
                `${rule.extensions.map(e => '.' + e).join(', ')} · tối đa ${rule.maxSizeMb}MB${
                  rule.maxCount && rule.maxCount > 1 ? ` · ${rule.maxCount} tệp` : ''
                }`}
            </AppText>
          </View>
        </Pressable>
      ) : null}
      {!multiple && files.length > 0 && !disabled ? (
        <Button title="Đổi tệp khác" variant="ghost" size="sm" icon={FileText} onPress={choose} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { gap: spacing.sm },
  tile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.5 },
  ext: { width: 40, height: 40, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  extText: { fontWeight: '800', fontSize: 10 },
  dropzone: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#F2B8B8',
    backgroundColor: '#FFF8F8',
  },
  dropIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
