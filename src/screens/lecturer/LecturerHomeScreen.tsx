import React, { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BookOpen, CalendarClock, CircleCheck, Clock, MessageSquareReply, Plus, Users } from 'lucide-react-native';
import { AppText } from '../../components/ui/AppText';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { Callout, StatTile } from '../../components/ui/Blocks';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Divider, SectionHeader } from '../../components/ui/Layout';
import { EmptyState, ErrorState, ListSkeleton } from '../../components/ui/States';
import { GroupedBarChart } from '../../components/charts/Charts';
import { useLecturerOverview } from '../../hooks/overview';
import type { AppStackParamList } from '../../navigation/types';
import { useAuthStore } from '../../store/authStore';
import { colors, spacing } from '../../theme';
import { dayjs, formatDeadline, greeting, hoursUntil } from '../../utils/date';

type Nav = NativeStackNavigationProp<AppStackParamList>;

export function LecturerHomeScreen() {
  const navigation = useNavigation<Nav>();
  const user = useAuthStore(s => s.user);
  const overview = useLecturerOverview();
  const [refreshing, setRefreshing] = useState(false);

  // Bài tập còn hạn, gần hết hạn nhất trước — giống khối "Bài tập sắp hết hạn" trên Web.
  const closingSoon = useMemo(
    () =>
      overview.assignments
        .filter(a => dayjs(a.dueDate).isAfter(dayjs()))
        .sort((a, b) => dayjs(a.dueDate).valueOf() - dayjs(b.dueDate).valueOf())
        .slice(0, 5),
    [overview.assignments],
  );

  const chartGroups = useMemo(
    () =>
      overview.stats
        .filter(s => s.submitted > 0 || s.assignmentCount > 0)
        .slice(0, 6)
        .map(s => ({
          label: s.course.courseCode,
          values: { graded: s.graded, ungraded: s.ungraded, appeals: s.appeals },
        })),
    [overview.stats],
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await overview.refetch();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
        }>
        <View style={styles.hello}>
          <View style={styles.flex}>
            <AppText variant="caption" secondary>
              {greeting()},
            </AppText>
            <AppText variant="h1" numberOfLines={1}>
              {user?.fullName ?? 'Giảng viên'}
            </AppText>
          </View>
          <Avatar name={user?.fullName} size={44} />
        </View>

        {overview.error ? <ErrorState error={overview.error} onRetry={overview.refetch} compact /> : null}

        <View style={styles.tiles}>
          <StatTile
            label="Tổng số sinh viên"
            value={overview.isLoadingDetails ? '…' : overview.totals.students}
            icon={Users}
            tone="primary"
          />
          <StatTile
            label="Lớp học của bạn"
            value={overview.courses.length}
            icon={BookOpen}
            tone="success"
            onPress={() => navigation.navigate('Tabs', { screen: 'Courses' })}
          />
        </View>
        <View style={styles.tiles}>
          <StatTile
            label="Bài chưa chấm"
            value={overview.isLoadingDetails ? '…' : overview.totals.ungraded}
            icon={Clock}
            tone="warning"
          />
          <StatTile
            label="Bài đã chấm"
            value={overview.isLoadingDetails ? '…' : overview.totals.graded}
            icon={CircleCheck}
            tone="info"
          />
        </View>

        {overview.totals.pendingAppeals > 0 ? (
          <Card onPress={() => navigation.navigate('LecturerAppeals')} accessibilityLabel="Phúc khảo chờ trả lời">
            <Callout tone="warning" icon={MessageSquareReply} title={`${overview.totals.pendingAppeals} yêu cầu phúc khảo chờ trả lời`}>
              Chạm để xem và trả lời sinh viên.
            </Callout>
          </Card>
        ) : null}

        <Card>
          <AppText variant="h3">Thống kê chấm bài theo lớp</AppText>
          {overview.isLoading || overview.isLoadingDetails ? (
            <ListSkeleton rows={2} />
          ) : chartGroups.length ? (
            <View style={styles.chart}>
              <GroupedBarChart
                groups={chartGroups}
                series={[
                  { key: 'graded', label: 'Đã chấm', color: colors.success },
                  { key: 'ungraded', label: 'Chưa chấm', color: colors.warning },
                  { key: 'appeals', label: 'Có phản hồi', color: colors.purple },
                ]}
              />
            </View>
          ) : (
            <EmptyState compact title="Chưa có bài nộp" description="Thống kê sẽ hiển thị khi sinh viên nộp bài." />
          )}
        </Card>

        <SectionHeader title="Bài tập sắp hết hạn" actionLabel="Xem lịch" onAction={() => navigation.navigate('Tabs', { screen: 'Schedule' })} />
        {overview.isLoading ? (
          <ListSkeleton rows={3} />
        ) : closingSoon.length === 0 ? (
          <EmptyState compact icon={CalendarClock} title="Không có bài tập đang mở" />
        ) : (
          <Card padded={false}>
            {closingSoon.map((a, index) => {
              const subs = overview.submissionsByAssignment[a._id] ?? [];
              const total = overview.studentCounts[a.course._id] ?? 0;
              const h = hoursUntil(a.dueDate);
              return (
                <View key={a._id}>
                  {index > 0 ? <Divider /> : null}
                  <Card
                    flat
                    onPress={() => navigation.navigate('AssignmentManage', { courseId: a.course._id, assignmentId: a._id })}
                    accessibilityLabel={`${a.title}, ${formatDeadline(a.dueDate)}, ${subs.length} trên ${total} bài đã nộp`}>
                    <View style={styles.row}>
                      <View style={styles.flex}>
                        <AppText variant="bodyStrong" numberOfLines={2}>
                          {a.title}
                        </AppText>
                        <AppText variant="caption" secondary numberOfLines={1}>
                          {a.course.courseCode} · {subs.length}/{total} đã nộp
                        </AppText>
                      </View>
                      <Badge label={formatDeadline(a.dueDate)} tone={h <= 24 ? 'danger' : h <= 72 ? 'warning' : 'info'} />
                    </View>
                  </Card>
                </View>
              );
            })}
          </Card>
        )}

        {!overview.isLoading && overview.courses.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="Bạn chưa có lớp học phần"
            description="Tạo lớp để thêm sinh viên, giao bài và chấm điểm."
            actionLabel="Tạo lớp học phần"
            onAction={() => navigation.navigate('CourseForm')}
          />
        ) : (
          <Button title="Tạo lớp học phần mới" icon={Plus} variant="secondary" onPress={() => navigation.navigate('CourseForm')} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl },
  flex: { flex: 1 },
  hello: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.xs },
  tiles: { flexDirection: 'row', gap: spacing.md },
  chart: { marginTop: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
