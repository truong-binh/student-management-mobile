import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Award, Info, TriangleAlert } from 'lucide-react-native';
import { AppText } from '../../../components/ui/AppText';
import { Badge } from '../../../components/ui/Badge';
import { Callout } from '../../../components/ui/Blocks';
import { Card } from '../../../components/ui/Card';
import { Divider } from '../../../components/ui/Layout';
import { EmptyState, ErrorState, ListSkeleton } from '../../../components/ui/States';
import { ATTENDANCE_BAN_THRESHOLD, GRADE_COMPONENT_TYPES } from '../../../constants';
import { useFinalGrade } from '../../../hooks/queries';
import { useAuthStore } from '../../../store/authStore';
import { colors, spacing } from '../../../theme';
import type { FinalGradeResult } from '../../../types/models';
import { formatScore, scoreLabel } from '../../../utils/grade';

export function FinalGradeView({ data }: { data: FinalGradeResult }) {
  const completed = data.status === 'COMPLETED';
  const label = scoreLabel(data.finalScore);
  const attendance = data.components.find(c => c.type === 'ATTENDANCE');
  const banned = typeof attendance?.score === 'number' && attendance.score < ATTENDANCE_BAN_THRESHOLD;
  return (
    <View style={styles.root}>
      <Card>
        <View style={styles.top}>
          <View style={styles.flex}>
            <AppText variant="caption" secondary>
              Điểm tổng kết (hệ 10)
            </AppText>
            <AppText variant="display" color={completed ? colors.primary : colors.textMuted}>
              {completed ? formatScore(data.finalScore, 2) : '—'}
            </AppText>
          </View>
          <View style={styles.badges}>
            <Badge label={completed ? 'Đã hoàn thành' : 'Đang cập nhật'} tone={completed ? 'success' : 'info'} />
            {completed ? <Badge label={label.label} tone={label.tone} /> : null}
          </View>
        </View>
        {!completed && data.message ? (
          <AppText variant="caption" secondary style={styles.mt}>
            {data.message}
          </AppText>
        ) : null}
      </Card>
      {banned ? (
        <Callout tone="danger" icon={TriangleAlert} title="Bị cấm thi">
          Điểm chuyên cần dưới {ATTENDANCE_BAN_THRESHOLD} nên điểm cuối kỳ được tính là 0.
        </Callout>
      ) : (
        <Callout tone="info" icon={Info}>
          Nếu điểm chuyên cần &lt; {ATTENDANCE_BAN_THRESHOLD}, bạn sẽ bị cấm thi (điểm cuối kỳ = 0).
        </Callout>
      )}
      <Card padded={false}>
        <View style={[styles.row, styles.head]}>
          <AppText variant="captionStrong" secondary style={styles.flex}>
            Đầu điểm
          </AppText>
          <AppText variant="captionStrong" secondary style={styles.weight}>
            Hệ số
          </AppText>
          <AppText variant="captionStrong" secondary style={styles.score}>
            Điểm
          </AppText>
        </View>
        {data.components.map((c, index) => (
          <View key={c.componentId ?? `${c.name}-${index}`}>
            <Divider />
            <View style={styles.row}>
              <View style={styles.flex}>
                <AppText variant="bodyStrong">{c.name}</AppText>
                <AppText variant="small" muted>
                  {GRADE_COMPONENT_TYPES[c.type] ?? c.type}
                </AppText>
              </View>
              <AppText style={styles.weight}>{c.weight}%</AppText>
              <AppText variant="h3" style={styles.score} color={c.score === null ? colors.textMuted : colors.text}>
                {c.score === null || c.score === undefined ? '—' : formatScore(c.score)}
              </AppText>
            </View>
          </View>
        ))}
      </Card>
    </View>
  );
}

export function StudentGradesTab({ courseId }: { courseId: string }) {
  const userId = useAuthStore(s => s.user?.id);
  const query = useFinalGrade(courseId, userId);
  if (query.isLoading) {
    return <ListSkeleton rows={4} />;
  }
  if (query.error) {
    return <ErrorState error={query.error} onRetry={() => query.refetch()} compact />;
  }
  if (!query.data) {
    return (
      <EmptyState
        compact
        icon={Award}
        title="Chưa có bảng điểm"
        description="Bảng điểm học phần sẽ hiển thị khi giảng viên bắt đầu nhập điểm."
      />
    );
  }
  return <FinalGradeView data={query.data} />;
}

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  badges: { alignItems: 'flex-end', gap: spacing.xs },
  mt: { marginTop: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  head: { paddingVertical: spacing.sm },
  weight: { width: 56, textAlign: 'center' },
  score: { width: 56, textAlign: 'right' },
});
