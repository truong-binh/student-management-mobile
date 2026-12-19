import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ClipboardList, Clock } from 'lucide-react-native';
import { AppText } from '../../../components/ui/AppText';
import { Badge } from '../../../components/ui/Badge';
import { Card } from '../../../components/ui/Card';
import { ChipGroup, Segmented } from '../../../components/ui/Controls';
import { EmptyState, ErrorState, ListSkeleton } from '../../../components/ui/States';
import { StudentAssignmentState, studentAssignmentState } from '../../../hooks/overview';
import { useCourseAssignments, useMySubmissions, useSubmissionByAssignment } from '../../../hooks/queries';
import type { AppStackParamList } from '../../../navigation/types';
import type { Submission } from '../../../types/models';
import { colors, spacing, Tone } from '../../../theme';
import { dayjs, formatDateTime, relativeDeadline } from '../../../utils/date';
import { formatScore } from '../../../utils/grade';

export const STUDENT_STATE_META: Record<StudentAssignmentState, { label: string; tone: Tone }> = {
  open: { label: 'Chưa nộp', tone: 'warning' },
  submitted: { label: 'Đã nộp · chờ chấm', tone: 'info' },
  graded: { label: 'Đã chấm', tone: 'success' },
  overdue: { label: 'Quá hạn', tone: 'danger' },
};

type Filter = 'all' | StudentAssignmentState;

export function StudentAssignmentsTab({ courseId }: { courseId: string }) {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const assignments = useCourseAssignments(courseId);
  const submissions = useMySubmissions();
  const byAssignment = useSubmissionByAssignment(submissions.data);
  const [filter, setFilter] = useState<Filter>('all');
  // Sắp xếp như Web: Mới nhất (giao gần đây) / Gần hạn nhất
  const [sort, setSort] = useState<'latest' | 'due'>('latest');

  const items = useMemo(() => {
    const now = Date.now();
    return (assignments.data?.assignments ?? [])
      .map(a => {
        const submission = byAssignment[a._id] ?? null;
        return { ...a, submission, state: studentAssignmentState(a, submission, now) };
      })
      .sort((a, b) =>
        sort === 'due'
          ? dayjs(a.dueDate).valueOf() - dayjs(b.dueDate).valueOf()
          : dayjs(b.createdAt ?? b.dueDate).valueOf() - dayjs(a.createdAt ?? a.dueDate).valueOf(),
      );
  }, [assignments.data, byAssignment, sort]);

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: items.length, open: 0, submitted: 0, graded: 0, overdue: 0 };
    items.forEach(i => (c[i.state] += 1));
    return c;
  }, [items]);

  const filtered = filter === 'all' ? items : items.filter(i => i.state === filter);

  if (assignments.isLoading || submissions.isLoading) {
    return <ListSkeleton rows={4} />;
  }
  if (assignments.error || submissions.error) {
    return (
      <ErrorState
        error={assignments.error ?? submissions.error}
        onRetry={() => {
          assignments.refetch();
          submissions.refetch();
        }}
        compact
      />
    );
  }

  return (
    <View style={styles.root}>
      <ChipGroup<Filter>
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'Tất cả', count: counts.all },
          { value: 'open', label: 'Chưa nộp', count: counts.open },
          { value: 'submitted', label: 'Chờ chấm', count: counts.submitted },
          { value: 'graded', label: 'Đã chấm', count: counts.graded },
          { value: 'overdue', label: 'Quá hạn', count: counts.overdue },
        ]}
      />
      <Segmented
        value={sort}
        onChange={setSort}
        options={[
          { value: 'latest', label: 'Mới nhất' },
          { value: 'due', label: 'Gần hạn nhất' },
        ]}
      />
      {filtered.length === 0 ? (
        <EmptyState compact icon={ClipboardList} title="Không có bài tập" description="Bài tập do giảng viên giao sẽ hiển thị tại đây." />
      ) : (
        filtered.map(item => {
          const meta = STUDENT_STATE_META[item.state];
          return (
            <Card
              key={item._id}
              onPress={() =>
                item.state === 'graded'
                  ? navigation.navigate('AssignmentResult', { courseId, assignmentId: item._id })
                  : navigation.navigate('AssignmentSubmit', { courseId, assignmentId: item._id })
              }
              accessibilityLabel={`${item.title}, ${meta.label}`}>
              <View style={styles.row}>
                <View style={styles.flex}>
                  <AppText variant="bodyStrong" numberOfLines={2}>
                    {item.title}
                  </AppText>
                  <View style={styles.meta}>
                    <Clock size={13} color={colors.textMuted} />
                    <AppText variant="small" secondary>
                      {formatDateTime(item.dueDate)}
                      {item.state === 'open' && relativeDeadline(item.dueDate) ? ` · ${relativeDeadline(item.dueDate)}` : ''}
                    </AppText>
                  </View>
                </View>
                {item.state === 'graded' && item.submission ? (
                  <AppText variant="h3" color={colors.primary}>
                    {formatScore(item.submission.score)}/{item.maxScore}
                  </AppText>
                ) : null}
              </View>
              {item.state === 'graded' && aiSnippet(item.submission) ? (
                <AppText variant="small" secondary numberOfLines={2} style={styles.ai}>
                  AI: {aiSnippet(item.submission)}
                </AppText>
              ) : null}
              <View style={styles.badges}>
                <Badge label={meta.label} tone={meta.tone} />
                {item.submission?.feedbackStatus === 'PENDING' ? <Badge label="Đang phúc khảo" tone="warning" /> : null}
              </View>
            </Card>
          );
        })
      )}
    </View>
  );
}

/** Một câu nhận xét AI ngắn để hiện trong danh sách (như Web). */
function aiSnippet(submission: Submission | null): string {
  return (submission?.aiFeedbackData?.summary || submission?.aiFeedback || '').trim();
}

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  badges: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm, flexWrap: 'wrap' },
  ai: { marginTop: spacing.sm, fontStyle: 'italic' },
});
