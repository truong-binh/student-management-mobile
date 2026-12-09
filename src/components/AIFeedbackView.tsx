import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Bot, CircleCheck, Lightbulb, TriangleAlert } from 'lucide-react-native';
import { colors, radius, spacing } from '../theme';
import type { AIFeedbackData } from '../types/models';
import { AppText } from './ui/AppText';
import { Card } from './ui/Card';
import { EmptyState } from './ui/States';

/** Nhận xét AI có cấu trúc: tóm tắt, điểm mạnh, lỗi (vị trí/dòng/đoạn mã/gợi ý sửa), nhận xét chung. */
export function AIFeedbackView({ data, text }: { data?: AIFeedbackData | null; text?: string | null }) {
  if (!data && !text) {
    return <EmptyState compact icon={Bot} title="Chưa có nhận xét" description="Nhận xét sẽ có sau khi bài được chấm." />;
  }
  if (!data) {
    return (
      <Card>
        <AppText selectable>{text}</AppText>
      </Card>
    );
  }
  return (
    <View style={styles.root}>
      {data.summary ? (
        <Card>
          <View style={styles.head}>
            <Bot size={18} color={colors.primary} />
            <AppText variant="h3">Tóm tắt</AppText>
          </View>
          <AppText selectable style={styles.body}>
            {data.summary}
          </AppText>
        </Card>
      ) : null}
      {data.strengths?.length ? (
        <Card>
          <View style={styles.head}>
            <CircleCheck size={18} color={colors.success} />
            <AppText variant="h3">Điểm mạnh</AppText>
          </View>
          {data.strengths.map((s, i) => (
            <View key={i} style={styles.bullet}>
              <View style={[styles.dot, { backgroundColor: colors.success }]} />
              <AppText selectable style={styles.flex}>
                {s}
              </AppText>
            </View>
          ))}
        </Card>
      ) : null}
      {data.errors?.length ? (
        <Card>
          <View style={styles.head}>
            <TriangleAlert size={18} color={colors.warning} />
            <AppText variant="h3">Lỗi cần khắc phục ({data.errors.length})</AppText>
          </View>
          {data.errors.map((e, i) => (
            <View key={i} style={styles.error}>
              {e.location || e.line ? (
                <AppText variant="captionStrong" color={colors.warning}>
                  {[e.location, e.line ? `dòng ${e.line}` : null].filter(Boolean).join(' · ')}
                </AppText>
              ) : null}
              {e.snippet ? (
                <View style={styles.code}>
                  <AppText variant="small" style={styles.mono} selectable>
                    {e.snippet}
                  </AppText>
                </View>
              ) : null}
              {e.issue ? <AppText selectable>{e.issue}</AppText> : null}
              {e.suggestion ? (
                <View style={styles.suggest}>
                  <Lightbulb size={14} color={colors.info} />
                  <AppText variant="caption" color={colors.info} style={styles.flex} selectable>
                    {e.suggestion}
                  </AppText>
                </View>
              ) : null}
            </View>
          ))}
        </Card>
      ) : null}
      {data.feedback ? (
        <Card>
          <AppText variant="h3">Nhận xét chung</AppText>
          <AppText selectable style={styles.body}>
            {data.feedback}
          </AppText>
        </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  body: { marginTop: spacing.sm },
  bullet: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm, alignItems: 'flex-start' },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 8 },
  error: {
    marginTop: spacing.md,
    padding: spacing.md,
    gap: 6,
    borderRadius: radius.md,
    backgroundColor: colors.warningSoft,
  },
  code: { backgroundColor: '#1E293B', borderRadius: radius.sm, padding: spacing.sm },
  mono: { color: '#E2E8F0', fontFamily: 'monospace' },
  suggest: { flexDirection: 'row', gap: 6, alignItems: 'flex-start' },
});
