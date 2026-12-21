import React, { useEffect, useMemo, useReducer, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { Download, FileWarning, RotateCw } from 'lucide-react-native';
import { AICodeReview } from '../../components/AICodeReview';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { IconButton } from '../../components/ui/Layout';
import type { AppScreenProps } from '../../navigation/types';
import { openExternalUrl } from '../../services/files';
import { colors, spacing } from '../../theme';
import { isCodeFile } from '../../utils/codeReview';
import { getExtension } from '../../utils/file';
import {
  GVIEW_CHECK_JS,
  GVIEW_MAX_ATTEMPTS,
  GVIEW_SILENT_AFTER_LOAD_MS,
  GVIEW_TIMEOUT_MS,
  PDF_SILENCE_TIMEOUT_MS,
  gviewUrl,
  initialPreviewState,
  parsePreviewMessage,
  pdfViewerHtml,
  previewReducer,
} from '../../utils/filePreview';
import { toast } from '../../utils/toast';

const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp']);
const PDF_BACKGROUND = '#525659';

function downloadFile(url: string) {
  openExternalUrl(url).catch(error => toast.error(error, 'Không mở được file'));
}

/** Nút tải ở thanh tiêu đề (gắn qua options của navigator). */
export function FilePreviewDownloadButton({ url }: { url: string }) {
  return <IconButton icon={Download} label="Tải về" color={colors.primary} onPress={() => downloadFile(url)} />;
}

/** Xem trước tệp ngay trong app (tương ứng nút "Xem" mở modal xem trước trên Web). */
export function FilePreviewScreen({ route }: AppScreenProps<'FilePreview'>) {
  const { url, name } = route.params;
  const ext = getExtension(name);
  const download = () => downloadFile(url);
  const [imageFailed, setImageFailed] = useState(false);

  if (IMAGE_EXTENSIONS.has(ext) && !imageFailed) {
    return (
      <View style={styles.imageWrap}>
        <Image source={{ uri: url }} style={styles.image} resizeMode="contain" onError={() => setImageFailed(true)} />
      </View>
    );
  }

  if (IMAGE_EXTENSIONS.has(ext)) {
    return <PreviewFailed onRetry={() => setImageFailed(false)} onDownload={download} />;
  }

  if (isCodeFile(name)) {
    return (
      <ScrollView contentContainerStyle={styles.code}>
        <AICodeReview title="Nội dung tệp" fileUrl={url} fileName={name} errors={[]} fallback={<Fallback onDownload={download} />} />
      </ScrollView>
    );
  }

  return <DocumentPreview url={url} name={name} onDownload={download} />;
}

/**
 * PDF: pdf.js vẽ ngay trong app. Lỗi (mất CDN, tệp hỏng…) → Google Docs Viewer.
 * Google Docs Viewer (Word…): tự tải lại khi gặp trang trắng, tối đa GVIEW_MAX_ATTEMPTS lần.
 */
function DocumentPreview({ url, name, onDownload }: { url: string; name: string; onDownload: () => void }) {
  const [state, dispatch] = useReducer(previewReducer, name, initialPreviewState);
  const { mode, attempt, round, ready, progress, beat, loaded, alive } = state;
  const pdfSource = useMemo(() => ({ html: pdfViewerHtml(url), baseUrl: 'https://localhost/' }), [url]);

  // Lưới an toàn: không có tín hiệu nào trong một khoảng thời gian → coi như lỗi.
  // Với PDF, mỗi lần trình xem báo còn chạy (đã tải xong pdf.js, tiến độ tải tệp) sẽ tính lại từ đầu.
  useEffect(() => {
    if (ready || mode === 'failed') return;
    const timer = setTimeout(
      () => dispatch(mode === 'pdfjs' ? { type: 'pdf-failed' } : { type: 'gview-blank', attempt }),
      mode === 'pdfjs' ? PDF_SILENCE_TIMEOUT_MS : GVIEW_TIMEOUT_MS,
    );
    return () => clearTimeout(timer);
  }, [mode, attempt, round, ready, beat]);

  // Google trả trang rỗng: WebView báo tải xong nhưng đoạn kiểm tra trong trang không lên tiếng.
  useEffect(() => {
    if (mode !== 'gview' || !loaded || alive || ready) return;
    const timer = setTimeout(() => dispatch({ type: 'gview-blank', attempt }), GVIEW_SILENT_AFTER_LOAD_MS);
    return () => clearTimeout(timer);
  }, [mode, attempt, loaded, alive, ready]);

  const onMessage = (event: WebViewMessageEvent) => {
    const next = parsePreviewMessage(event.nativeEvent.data);
    if (next) dispatch(next.type === 'gview-blank' ? { ...next, attempt } : next);
  };

  if (mode === 'failed') {
    return <PreviewFailed onRetry={() => dispatch({ type: 'retry' })} onDownload={onDownload} />;
  }

  const loadingText =
    mode === 'pdfjs'
      ? progress !== null && progress < 100
        ? `Đang tải tệp… ${progress}%`
        : 'Đang mở tệp…'
      : attempt > 0
        ? `Đang tải lại bản xem trước (lần ${attempt + 1}/${GVIEW_MAX_ATTEMPTS})…`
        : 'Đang tải bản xem trước…';

  return (
    <View style={[styles.flex, mode === 'pdfjs' && styles.pdfBackground]}>
      {mode === 'pdfjs' ? (
        <WebView
          key={`pdf-${round}`}
          source={pdfSource}
          originWhitelist={['*']}
          style={styles.pdfWeb}
          onMessage={onMessage}
          onError={() => dispatch({ type: 'pdf-failed' })}
          setSupportMultipleWindows={false}
        />
      ) : (
        <WebView
          key={`gview-${round}-${attempt}`}
          source={{ uri: gviewUrl(url, attempt) }}
          style={styles.web}
          injectedJavaScript={GVIEW_CHECK_JS}
          onMessage={onMessage}
          onLoadEnd={() => dispatch({ type: 'loaded', attempt })}
          onError={() => dispatch({ type: 'gview-blank', attempt })}
          onHttpError={() => dispatch({ type: 'gview-blank', attempt })}
          setSupportMultipleWindows={false}
        />
      )}
      {ready ? null : (
        <View style={styles.loading} pointerEvents="none">
          <ActivityIndicator color={colors.primary} />
          <AppText variant="caption" secondary>
            {loadingText}
          </AppText>
        </View>
      )}
    </View>
  );
}

function PreviewFailed({ onRetry, onDownload }: { onRetry: () => void; onDownload: () => void }) {
  return (
    <View style={styles.center}>
      <FileWarning size={40} color={colors.textMuted} />
      <AppText variant="bodyStrong">Không xem trước được tệp này</AppText>
      <AppText variant="caption" secondary style={styles.centerText}>
        Kiểm tra kết nối mạng rồi thử lại, hoặc tải về và mở bằng ứng dụng khác trên máy.
      </AppText>
      <View style={styles.actions}>
        <Button title="Thử lại" icon={RotateCw} onPress={onRetry} fullWidth />
        <Button title="Tải về / mở bằng ứng dụng khác" icon={Download} variant="outline" onPress={onDownload} fullWidth />
      </View>
    </View>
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
  flex: { flex: 1, backgroundColor: colors.surface },
  pdfBackground: { backgroundColor: PDF_BACKGROUND },
  web: { flex: 1, backgroundColor: colors.surface },
  pdfWeb: { flex: 1, backgroundColor: PDF_BACKGROUND },
  loading: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: colors.surface },
  imageWrap: { flex: 1, backgroundColor: '#111' },
  image: { flex: 1 },
  code: { padding: spacing.lg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.xl },
  centerText: { textAlign: 'center' },
  actions: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.sm },
});
