import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Bot, CircleAlert, CircleX, FileCode, Info, Lightbulb, MessageSquareText } from 'lucide-react-native';
import { colors, radius, spacing } from '../theme';
import type { AIErrorItem } from '../types/models';
import { cleanSuggestion, groupReviewByLine, reviewLine, reviewSeverity, ReviewSeverity } from '../utils/codeReview';
import { AppText } from './ui/AppText';
import { Badge } from './ui/Badge';

/** Giới hạn để không render quá nặng trên điện thoại. */
const MAX_LINES = 400;
const MAX_CHARS = 200_000;

const SEVERITY: Record<
  ReviewSeverity,
  {
    label: string;
    fg: string;
    bg: string;
    border: string;
    icon: typeof CircleX;
  }
> = {
  error: {
    label: 'LỖI',
    fg: '#C53030',
    bg: '#FFF5F5',
    border: '#FEB2B2',
    icon: CircleX,
  },
  warning: {
    label: 'CẢNH BÁO',
    fg: '#B7791F',
    bg: '#FFFAF0',
    border: '#F6D58E',
    icon: CircleAlert,
  },
  suggestion: {
    label: 'GỢI Ý',
    fg: '#2F855A',
    bg: '#F0FFF4',
    border: '#9AE6B4',
    icon: Info,
  },
};

async function fetchSource(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const text = await res.text();
  if (text.includes('\u0000')) {
    throw new Error('binary');
  }
  return text.length > MAX_CHARS ? text.slice(0, MAX_CHARS) : text;
}

/**
 * Review mã nguồn kiểu GitHub như bản Web (components/AICodeReview): hiện từng dòng code,
 * nhận xét của AI chèn ngay dưới dòng bị lỗi. Không đọc được file → hiện `fallback`.
 */
export function AICodeReview({
  fileUrl,
  fileName,
  errors,
  summary,
  fallback,
  title = 'Phân tích mã nguồn bởi AI',
}: {
  fileUrl: string;
  fileName: string;
  errors: AIErrorItem[];
  summary?: string;
  fallback: React.ReactNode;
  title?: string;
}) {
  const source = useQuery({
    queryKey: ['submission-source', fileUrl],
    queryFn: () => fetchSource(fileUrl),
    staleTime: Infinity,
    retry: 1,
  });

  if (source.isLoading) {
    return (
      <View style={[styles.card, styles.loading]}>
        <ActivityIndicator color={colors.primary} />
        <AppText variant="caption" secondary>
          Đang đọc mã nguồn…
        </AppText>
      </View>
    );
  }
  if (source.isError || source.data === undefined) {
    return <>{fallback}</>;
  }

  const allLines = source.data.replace(/\r\n?/g, '\n').split('\n');
  if (allLines.length > 1 && allLines[allLines.length - 1] === '') {
    allLines.pop();
  }
  const lines = allLines.slice(0, MAX_LINES);
  const { byLine, general } = groupReviewByLine(errors, lines.length);
  const errorCount = errors.filter(e => reviewSeverity(e) === 'error').length;
  const warningCount = errors.filter(e => reviewSeverity(e) === 'warning').length;
  const gutterWidth = Math.max(32, String(lines.length).length * 9 + 16);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          {/* Chỉ xem nội dung tệp (không có nhận xét AI) → icon tệp thay cho robot */}
          {errors.length || summary ? (
            <Bot size={20} color={colors.textInverse} />
          ) : (
            <FileCode size={20} color={colors.textInverse} />
          )}
        </View>
        <View style={styles.flex}>
          <AppText variant="h3">{title}</AppText>
          <AppText variant="small" muted numberOfLines={1}>
            {fileName}
          </AppText>
          <View style={styles.badges}>
            <Badge label={`${allLines.length} dòng code`} tone="info" />
            {errors.length ? (
              <>
                <Badge label={`${errorCount} lỗi`} tone="danger" />
                <Badge label={`${warningCount} cảnh báo`} tone="warning" />
              </>
            ) : null}
          </View>
        </View>
      </View>

      {general.length ? (
        <View style={styles.generalBlock}>
          {general.map((item, i) => (
            <ReviewComment
              key={`g-${i}`}
              item={item}
              fallbackLocation={reviewLine(item) ? `Dòng ${reviewLine(item)}` : 'Toàn bài'}
            />
          ))}
        </View>
      ) : null}

      <View style={styles.code}>
        {lines.map((text, index) => {
          const lineNumber = index + 1;
          const comments = byLine.get(lineNumber);
          const tone = comments ? SEVERITY[reviewSeverity(comments[0])] : null;
          return (
            <React.Fragment key={lineNumber}>
              <View style={[styles.line, tone && { backgroundColor: tone.bg }]}>
                <View style={[styles.gutter, { width: gutterWidth }, tone && { borderLeftColor: tone.fg }]}>
                  <AppText style={styles.lineNo}>{lineNumber}</AppText>
                </View>
                <AppText style={styles.codeText} selectable>
                  {text.replace(/\t/g, '    ') || ' '}
                </AppText>
              </View>
              {comments?.map((item, i) => (
                <View key={`c-${lineNumber}-${i}`} style={[styles.commentWrap, { paddingLeft: gutterWidth - 12 }]}>
                  <ReviewComment item={item} fallbackLocation={`Dòng ${lineNumber}`} />
                </View>
              ))}
            </React.Fragment>
          );
        })}
        {allLines.length > lines.length ? (
          <AppText variant="small" muted style={styles.truncated}>
            Chỉ hiển thị {lines.length}/{allLines.length} dòng đầu.
          </AppText>
        ) : null}
      </View>

      {summary ? (
        <View style={styles.footer}>
          <View style={styles.footerHead}>
            <MessageSquareText size={16} color={colors.text} />
            <AppText variant="bodyStrong">Tổng kết đánh giá</AppText>
          </View>
          <AppText variant="caption" secondary selectable style={styles.footerText}>
            {summary}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

/** Một bình luận "Reviewer AI" như khung comment trên GitHub. */
function ReviewComment({ item, fallbackLocation }: { item: AIErrorItem; fallbackLocation: string }) {
  const tone = SEVERITY[reviewSeverity(item)];
  const Icon = tone.icon;
  return (
    <View style={styles.commentRow}>
      <View style={[styles.avatar, { backgroundColor: tone.fg }]}>
        <Bot size={14} color={colors.textInverse} />
      </View>
      <View style={[styles.comment, { borderColor: tone.border }]}>
        <View style={styles.commentHead}>
          <AppText variant="captionStrong">Reviewer AI</AppText>
          <View style={[styles.severity, { borderColor: tone.fg }]}>
            <AppText variant="small" color={tone.fg} style={styles.severityText}>
              {tone.label}
            </AppText>
          </View>
          <AppText variant="small" muted numberOfLines={1} style={styles.location}>
            {item.location || fallbackLocation}
          </AppText>
        </View>
        <View style={styles.commentBody}>
          {item.issue ? (
            <View style={styles.issue}>
              <Icon size={15} color={tone.fg} style={styles.issueIcon} />
              <AppText variant="caption" style={styles.flex} selectable>
                {item.issue}
              </AppText>
            </View>
          ) : null}
          {item.suggestion ? (
            <View style={styles.suggest}>
              <View style={styles.suggestHead}>
                <Lightbulb size={13} color="#2B6CB0" />
                <AppText variant="small" color="#2B6CB0" style={styles.severityText}>
                  Gợi ý chỉnh sửa
                </AppText>
              </View>
              <AppText style={styles.suggestText} selectable>
                {cleanSuggestion(item.suggestion)}
              </AppText>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const MONO = 'monospace';

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  loading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
    alignItems: 'flex-start',
  },
  headerIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: spacing.sm,
  },
  generalBlock: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  code: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: '#FFFFFF',
    paddingVertical: 4,
  },
  line: { flexDirection: 'row', alignItems: 'flex-start' },
  gutter: {
    alignItems: 'flex-end',
    paddingRight: 8,
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
    backgroundColor: '#F7F8FA',
    alignSelf: 'stretch',
  },
  lineNo: { fontFamily: MONO, fontSize: 11, lineHeight: 19, color: '#A0AEC0' },
  codeText: {
    flex: 1,
    fontFamily: MONO,
    fontSize: 12,
    lineHeight: 19,
    color: '#1A202C',
    paddingHorizontal: 8,
  },
  commentWrap: {
    paddingRight: spacing.sm,
    paddingVertical: spacing.sm,
    backgroundColor: '#F7F8FA',
  },
  commentRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  avatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  comment: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  commentHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    backgroundColor: '#FAFBFC',
  },
  severity: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  severityText: { fontWeight: '700' },
  location: { flex: 1, textAlign: 'right' },
  commentBody: { padding: spacing.md, gap: spacing.sm },
  issue: { flexDirection: 'row', gap: 6, alignItems: 'flex-start' },
  issueIcon: { marginTop: 1 },
  suggest: {
    borderWidth: 1,
    borderColor: '#BEE3F8',
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  suggestHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    backgroundColor: '#EBF8FF',
  },
  suggestText: {
    fontFamily: MONO,
    fontSize: 12,
    lineHeight: 18,
    color: '#22543D',
    backgroundColor: '#F0FFF4',
    padding: spacing.sm,
  },
  truncated: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  footer: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  footerHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  footerText: { marginTop: 2 },
});
