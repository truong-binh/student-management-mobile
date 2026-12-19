import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ClipboardList, Clock, Plus } from 'lucide-react-native';
import { DonutChart } from '../../../components/charts/Charts';
import { AppText } from '../../../components/ui/AppText';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { ChipGroup, ProgressBar } from '../../../components/ui/Controls';
import { EmptyState, ErrorState, ListSkeleton } from '../../../components/ui/States';
import { useCourseAssignments, useStudentCounts, useSubmissionsForAssignments } from '../../../hooks/queries';
import type { AppStackParamList } from '../../../navigation/types';
import { colors, spacing } from '../../../theme';
import { dayjs, formatDateTime, formatDeadline } from '../../../utils/date';
import { isGraded } from '../../../utils/grade';

export function LecturerAssignmentsTab({ courseId }: { courseId: string }) {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const assignments = useCourseAssignments(courseId);
  const list = useMemo(
    () =>
      [...(assignments.data?.assignments ?? [])].sort(
        (a, b) => dayjs(b.dueDate).valueOf() - dayjs(a.dueDate).valueOf(),
      ),
    [assignments.data],
  );
  const ids = useMemo(() => list.map(a => a._id), [list]);
  const submissions = useSubmissionsForAssignments(ids);
  const counts = useStudentCounts([courseId]);
  const total = counts.counts[courseId] ?? 0;
  // Lọc + "Thống kê bài tập" như Web: TẤT CẢ / ĐANG MỞ / QUÁ HẠN (đã hết hạn nộp)
  const [filter, setFilter] = useState<'all' | 'open' | 'closed'>('all');
  const openCount = useMemo(() => list.filter(a => dayjs(a.dueDate).isAfter(dayjs())).length, [list]);
  const closedCount = list.length - openCount;
  const shown = filter === 'all' ? list : list.filter(a => dayjs(a.dueDate).isAfter(dayjs()) === (filter === 'open'));

  return (
    <View style={styles.root}>
      <Button
        title="Giao bài tập mới"
        icon={Plus}
        onPress={() => navigation.navigate('AssignmentForm', { courseId })}
      />
      {assignments.isLoading ? (
        <ListSkeleton rows={4} />
      ) : assignments.error ? (
        <ErrorState error={assignments.error} onRetry={() => assignments.refetch()} compact />
      ) : list.length === 0 ? (
        <EmptyState
          compact
          icon={ClipboardList}
          title="Chưa có bài tập"
          description="Giao bài tập để sinh viên nộp và được AI chấm điểm."
        />
      ) : (
        <>
          <Card>
            <AppText variant="h3">Thống kê bài tập</AppText>
            <View style={styles.donut}>
              <DonutChart
                segments={[
                  { value: openCount, color: colors.chartTeal, label: 'Đang mở' },
                  { value: closedCount, color: colors.chartRed, label: 'Quá hạn' },
                ]}
                centerValue={String(list.length)}
                centerLabel="tổng cộng"
              />
            </View>
          </Card>
          <ChipGroup
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'Tất cả', count: list.length },
              { value: 'open', label: 'Đang mở', count: openCount },
              { value: 'closed', label: 'Quá hạn', count: closedCount },
            ]}
          />
          {shown.length === 0 ? (
            <EmptyState
              compact
              icon={ClipboardList}
              title="Không có bài tập"
              description="Không có bài tập nào ở trạng thái này."
            />
          ) : null}
        </>
      )}
      {list.length
        ? shown.map(a => {
            const subs = submissions.byAssignment[a._id] ?? [];
            const graded = subs.filter(isGraded).length;
            const pendingAppeals = subs.filter(s => s.feedbackStatus === 'PENDING').length;
            const open = dayjs(a.dueDate).isAfter(dayjs());
            return (
              <Card
                key={a._id}
                onPress={() => navigation.navigate('AssignmentManage', { courseId, assignmentId: a._id })}
                accessibilityLabel={`${a.title}, ${subs.length} trên ${total} bài đã nộp`}
              >
                <View style={styles.row}>
                  <View style={styles.flex}>
                    <AppText variant="bodyStrong" numberOfLines={2}>
                      {a.title}
                    </AppText>
                    <View style={styles.meta}>
                      <Clock size={13} color={colors.textMuted} />
                      <AppText variant="small" secondary>
                        {formatDateTime(a.dueDate)} · {a.maxScore} điểm
                      </AppText>
                    </View>
                  </View>
                  <Badge label={open ? formatDeadline(a.dueDate) : 'Đã đóng'} tone={open ? 'primary' : 'neutral'} />
                </View>
                <View style={styles.progress}>
                  <View style={styles.progressLabel}>
                    <AppText variant="small" secondary>
                      Đã nộp {subs.length}/{total} · Đã chấm {graded}
                    </AppText>
                    {pendingAppeals ? <Badge label={`${pendingAppeals} phúc khảo`} tone="warning" /> : null}
                  </View>
                  <ProgressBar value={total ? subs.length / total : 0} tone="success" height={6} />
                </View>
              </Card>
            );
          })
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  donut: { marginTop: spacing.md },
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  progress: { marginTop: spacing.md, gap: 6 },
  progressLabel: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
