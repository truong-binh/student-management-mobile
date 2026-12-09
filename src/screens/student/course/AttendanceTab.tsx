import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { CalendarCheck, TriangleAlert } from 'lucide-react-native';
import { AppText } from '../../../components/ui/AppText';
import { Badge } from '../../../components/ui/Badge';
import { Callout } from '../../../components/ui/Blocks';
import { Card } from '../../../components/ui/Card';
import { Divider } from '../../../components/ui/Layout';
import { DonutChart } from '../../../components/charts/Charts';
import { EmptyState, ErrorState, ListSkeleton } from '../../../components/ui/States';
import { ATTENDANCE_BAN_THRESHOLD, ATTENDANCE_LABELS } from '../../../constants';
import { useMyAttendance } from '../../../hooks/queries';
import { colors, spacing, toneColors } from '../../../theme';
import { formatDate, formatDateTime } from '../../../utils/date';
import { attendanceScore } from '../../../utils/grade';

export function StudentAttendanceTab({ courseId }: { courseId: string }) {
  const query = useMyAttendance(courseId);
  const records = useMemo(
    () => [...(query.data?.records ?? [])].sort((a, b) => a.weekNumber - b.weekNumber),
    [query.data],
  );

  if (query.isLoading) {
    return <ListSkeleton rows={4} />;
  }
  if (query.error) {
    return <ErrorState error={query.error} onRetry={() => query.refetch()} compact />;
  }

  const summary = query.data?.summary ?? { total: 0, present: 0, excused: 0, absent: 0, late: 0 };
  const score = attendanceScore(summary);
  const banned = summary.total > 0 && score < ATTENDANCE_BAN_THRESHOLD;

  return (
    <View style={styles.root}>
      <Card>
        <View style={styles.summary}>
          <DonutChart
            size={110}
            segments={[
              { label: ATTENDANCE_LABELS.PRESENT.label, value: summary.present, color: toneColors.success.fg },
              { label: ATTENDANCE_LABELS.LATE.label, value: summary.late, color: toneColors.warning.fg },
              { label: ATTENDANCE_LABELS.EXCUSED.label, value: summary.excused, color: toneColors.info.fg },
              { label: ATTENDANCE_LABELS.ABSENT.label, value: summary.absent, color: toneColors.danger.fg },
            ]}
            centerValue={score.toFixed(1)}
            centerLabel="điểm CC"
          />
          <View style={styles.legend}>
            {(['PRESENT', 'LATE', 'EXCUSED', 'ABSENT'] as const).map(key => (
              <View key={key} style={styles.legendRow}>
                <View style={[styles.dot, { backgroundColor: toneColors[ATTENDANCE_LABELS[key].tone].fg }]} />
                <AppText variant="caption" secondary style={styles.flex}>
                  {ATTENDANCE_LABELS[key].label}
                </AppText>
                <AppText variant="captionStrong">
                  {key === 'PRESENT'
                    ? summary.present
                    : key === 'LATE'
                    ? summary.late
                    : key === 'EXCUSED'
                    ? summary.excused
                    : summary.absent}
                </AppText>
              </View>
            ))}
          </View>
        </View>
        <AppText variant="small" muted style={styles.formula}>
          Điểm chuyên cần = 10 − 1 × buổi vắng − 0,5 × (đi muộn + nghỉ có phép)
        </AppText>
      </Card>
      {banned ? (
        <Callout tone="danger" icon={TriangleAlert} title="Cảnh báo cấm thi">
          Điểm chuyên cần dưới {ATTENDANCE_BAN_THRESHOLD}: theo quy định, điểm thi cuối kỳ sẽ bị tính là 0.
        </Callout>
      ) : null}
      {records.length === 0 ? (
        <EmptyState compact icon={CalendarCheck} title="Chưa có dữ liệu điểm danh" description="Giảng viên chưa nhập điểm danh cho lớp này." />
      ) : (
        <Card padded={false}>
          {records.map((r, index) => {
            const meta = ATTENDANCE_LABELS[r.status];
            return (
              <View key={r._id}>
                {index > 0 ? <Divider /> : null}
                <View style={styles.record}>
                  <View style={styles.week}>
                    <AppText variant="small" muted>
                      Tuần
                    </AppText>
                    <AppText variant="h3">{r.weekNumber}</AppText>
                  </View>
                  <View style={styles.flex}>
                    <AppText variant="bodyStrong">{r.sessionDate ? formatDate(r.sessionDate) : `Buổi tuần ${r.weekNumber}`}</AppText>
                    <AppText variant="small" muted>
                      Ghi nhận {formatDateTime(r.recordedAt)}
                    </AppText>
                  </View>
                  <Badge label={meta.label} tone={meta.tone} />
                </View>
              </View>
            );
          })}
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  flex: { flex: 1 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  legend: { flex: 1, gap: spacing.sm },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 10, height: 10, borderRadius: 5 },
  formula: { marginTop: spacing.md },
  record: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  week: { width: 44, alignItems: 'center', backgroundColor: colors.background, borderRadius: 10, paddingVertical: 4 },
});
