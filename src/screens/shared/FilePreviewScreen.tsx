import React, { useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Download, FileWarning } from 'lucide-react-native';
import { AICodeReview } from '../../components/AICodeReview';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { IconButton } from '../../components/ui/Layout';
import type { AppScreenProps } from '../../navigation/types';
import { openExternalUrl } from '../../services/files';
import { colors, spacing } from '../../theme';
import { isCodeFile } from '../../utils/codeReview';
import { getExtension } from '../../utils/file';
import { toast } from '../../utils/toast';

const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp']);

function downloadFile(url: string) {
  openExternalUrl(url).catch(error => toast.error(error, 'Không mở được file'));
}

/** Nút tải ở thanh tiêu đề (gắn qua options của navigator). */
export function FilePreviewDownloadButton({ url }: { url: string }) {
  return <IconButton icon={Download} label="Tải về" color={colors.primary} onPress={() => downloadFile(url)} />;
}

/** Google Docs viewer — cùng cách bản Web xem trước PDF/Word/Excel/PowerPoint trong modal. */
function viewerUrl(url: string) {
  return `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(url)}`;
}

/** Xem trước tệp ngay trong app (tương ứng nút "Xem" mở modal xem trước trên Web). */
export function FilePreviewScreen({ route }: AppScreenProps<'FilePreview'>) {
  const { url, name } = route.params;
  const ext = getExtension(name);
  const [failed, setFailed] = useState(false);
  const download = () => downloadFile(url);

  if (failed) {
    return (
      <View style={styles.center}>
        <FileWarning size={40} color={colors.textMuted} />
        <AppText variant="bodyStrong">Không xem trước được tệp này</AppText>
        <AppText variant="caption" secondary style={styles.centerText}>
          Bạn có thể tải về và mở bằng ứng dụng khác trên máy.
        </AppText>
        <Button title="Tải về / mở bằng ứng dụng khác" icon={Download} onPress={download} />
      </View>
    );
  }

  if (IMAGE_EXTENSIONS.has(ext)) {
    return (
      <View style={styles.imageWrap}>
        <Image source={{ uri: url }} style={styles.image} resizeMode="contain" onError={() => setFailed(true)} />
      </View>
    );
  }

  if (isCodeFile(name)) {
    return (
      <ScrollView contentContainerStyle={styles.code}>
        <AICodeReview title="Nội dung tệp" fileUrl={url} fileName={name} errors={[]} fallback={<Fallback onDownload={download} />} />
      </ScrollView>
    );
  }

  return (
    <WebView
      source={{ uri: viewerUrl(url) }}
      style={styles.web}
      startInLoadingState
      renderLoading={() => (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
          <AppText variant="caption" secondary>
            Đang tải bản xem trước…
          </AppText>
        </View>
      )}
      onError={() => setFailed(true)}
      onHttpError={() => setFailed(true)}
      setSupportMultipleWindows={false}
    />
  );
}

function Fallback({ onDownload }: { onDownload: () => void }) {
  return (
    <View style={styles.center}>
      <AppText variant="bodyStrong">Không đọc được nội dung tệp</AppText>
      <Button title="Tải về / mở bằng ứng dụng khác" icon={Download} onPress={onDownload} />
    </View>
  );
}

const styles = StyleSheet.create({
  web: { flex: 1, backgroundColor: colors.surface },
  loading: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: colors.surface },
  imageWrap: { flex: 1, backgroundColor: '#111' },
  image: { flex: 1 },
  code: { padding: spacing.lg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.xl },
  centerText: { textAlign: 'center' },
});
