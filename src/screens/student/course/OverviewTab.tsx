import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CalendarCheck, CalendarX2, Percent } from 'lucide-react-native';
import { DonutChart } from '../../../components/charts/Charts';
import { AppText } from '../../../components/ui/AppText';
import { StatTile } from '../../../components/ui/Blocks';
import { Card } from '../../../components/ui/Card';
import {
  AnnouncementPreview,
  MaterialsBlock,
  SyllabusBlock,
  useCourseResources,
} from '../../../components/course/CourseResources';
import { studentAssignmentState } from '../../../hooks/overview';
import {
  useCourseAssignments,
  useMyAttendance,
  useMySubmissions,
  useSubmissionByAssignment,
} from '../../../hooks/queries';
import type { AppStackParamList } from '../../../navigation/types';
import { colors, spacing } from '../../../theme';

export function StudentOverviewTab({ courseId }: { courseId: string }) {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const resources = useCourseResources(courseId);
  const attendance = useMyAttendance(courseId);
  const summary = attendance.data?.summary;
  // Cùng công thức với Web: tỉ lệ có mặt = (tổng − vắng) / tổng.
  const rate =
    summary && summary.total > 0 ? Math.round(((summary.total - summary.absent) / summary.total) * 100) : null;

  // "Trạng thái bài tập" như Web: Đang mở / Đã nộp / Quá hạn (chưa nộp mà đã hết hạn)
  const assignments = useCourseAssignments(courseId);
  const mySubmissions = useMySubmissions();
  const byAssignment = useSubmissionByAssignment(mySubmissions.data);
  const status = useMemo(() => {
    const now = Date.now();
    const c = { opening: 0, submitted: 0, overdue: 0 };
    (assignments.data?.assignments ?? []).forEach(a => {
      const state = studentAssignmentState(a, byAssignment[a._id] ?? null, now);
      if (state === 'submitted' || state === 'graded') {
        c.submitted += 1;
      } else if (state === 'overdue') {
        c.overdue += 1;
      } else {
        c.opening += 1;
      }
    });
    return c;
  }, [assignments.data, byAssignment]);
  const assignmentTotal = status.opening + status.submitted + status.overdue;

  return (
    <View style={styles.root}>
      <View style={styles.tiles}>
        <StatTile label="Số buổi" value={attendance.isLoading ? '…' : summary?.total ?? 0} icon={CalendarCheck} />
        <StatTile label="Buổi vắng" value={attendance.isLoading ? '…' : summary?.absent ?? 0} icon={CalendarX2} />
        <StatTile label="Chuyên cần" value={rate === null ? '—' : `${rate}%`} icon={Percent} />
      </View>
      {assignmentTotal ? (
        <Card>
          <AppText variant="h3">Trạng thái bài tập</AppText>
          <View style={styles.donut}>
            <DonutChart
              segments={[
                { value: status.opening, color: colors.chartBlue, label: 'Đang mở' },
                { value: status.submitted, color: colors.chartTeal, label: 'Đã nộp' },
                { value: status.overdue, color: colors.chartRed, label: 'Quá hạn' },
              ]}
              centerValue={String(assignmentTotal)}
              centerLabel="bài tập"
            />
          </View>
        </Card>
      ) : null}
      <AnnouncementPreview
        items={resources.announcements.data}
        isLoading={resources.announcements.isLoading}
        error={resources.announcements.error}
        onRetry={() => resources.announcements.refetch()}
        onSeeAll={() => navigation.navigate('Announcements', { courseId })}
      />
      <SyllabusBlock
        syllabus={resources.syllabus.data}
        isLoading={resources.syllabus.isLoading}
        error={resources.syllabus.error}
        onRetry={() => resources.syllabus.refetch()}
      />
      <MaterialsBlock
        materials={resources.materials.data}
        isLoading={resources.materials.isLoading}
        error={resources.materials.error}
        onRetry={() => resources.materials.refetch()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  tiles: { flexDirection: 'row', gap: spacing.sm },
  donut: { marginTop: spacing.md },
});
