import React, { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BookOpen, CalendarClock, ClipboardCheck, Clock, Layers, Star } from 'lucide-react-native';
import { AppText } from '../../components/ui/AppText';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { StatTile } from '../../components/ui/Blocks';
import { Card } from '../../components/ui/Card';
import { Divider, SectionHeader } from '../../components/ui/Layout';
import { EmptyState, ErrorState, ListSkeleton } from '../../components/ui/States';
import { DonutChart } from '../../components/charts/Charts';
import { useStudentOverview } from '../../hooks/overview';
import type { AppStackParamList } from '../../navigation/types';
import type { Course } from '../../types/models';
import { useAuthStore } from '../../store/authStore';
import { colors, spacing } from '../../theme';
import { dayjs, formatDeadline, greeting, hoursUntil } from '../../utils/date';
import { assignmentOf, courseOfAssignment, idOf } from '../../utils/entity';
import { average, formatScore, scoreLabel } from '../../utils/grade';

type Nav = NativeStackNavigationProp<AppStackParamList>;

export function StudentHomeScreen() {
  const navigation = useNavigation<Nav>();
  const user = useAuthStore(s => s.user);
  const overview = useStudentOverview();
  const [refreshing, setRefreshing] = useState(false);

  const pending = useMemo(() => overview.items.filter(i => i.state === 'open' || i.state === 'overdue'), [overview.items]);
  const upcoming = useMemo(
    () =>
      overview.items
        .filter(i => i.state === 'open')
        .sort((a, b) => dayjs(a.dueDate).valueOf() - dayjs(b.dueDate).valueOf())
        .slice(0, 5),
    [overview.items],
  );
  const recentGrades = useMemo(
    () =>
      [...overview.gradedSubmissions]
        .sort(
          (a, b) =>
            dayjs(b.gradedAt ?? b.updatedAt ?? b.createdAt).valueOf() -
            dayjs(a.gradedAt ?? a.updatedAt ?? a.createdAt).valueOf(),
        )
        .slice(0, 5),
    [overview.gradedSubmissions],
  );
  const avg = average(overview.gradedSubmissions.map(s => s.score as number));
  const credits = overview.courses.reduce((sum, c) => sum + Number(c.credits || 0), 0);
  const counts = useMemo(() => {
    const c = { open: 0, submitted: 0, graded: 0, overdue: 0 };
    overview.items.forEach(i => (c[i.state] += 1));
    return c;
  }, [overview.items]);

  const courseById = useMemo(() => {
    const map: Record<string, Course> = {};
    overview.courses.forEach(c => (map[c._id] = c));
    return map;
  }, [overview.courses]);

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
              {user?.fullName ?? 'Sinh viên'}
            </AppText>
          </View>
          <Avatar name={user?.fullName} size={44} />
        </View>

        {overview.error ? <ErrorState error={overview.error} onRetry={overview.refetch} compact /> : null}

        <View style={styles.tiles}>
          <StatTile
            label="Lớp học phần"
            value={overview.courses.length}
            icon={BookOpen}
            tone="primary"
            onPress={() => navigation.navigate('Tabs', { screen: 'Courses' })}
          />
          <StatTile
            label="Điểm TB bài tập"
            value={avg === null ? '—' : avg.toFixed(2)}
            icon={Star}
            tone="success"
            hint={avg === null ? 'Chưa có điểm' : scoreLabel(avg).label}
            onPress={() => navigation.navigate('GradeOverview')}
          />
        </View>
        <View style={styles.tiles}>
          <StatTile
            label="Bài chưa nộp"
            value={pending.length}
            icon={Clock}
            tone={pending.length ? 'warning' : 'neutral'}
            hint={counts.overdue ? `${counts.overdue} bài quá hạn` : undefined}
            onPress={() => navigation.navigate('UpcomingDeadlines')}
          />
          <StatTile label="Tổng tín chỉ" value={credits} icon={Layers} tone="purple" />
        </View>

        {overview.items.length ? (
          <Card>
            <AppText variant="h3">Tình trạng bài tập</AppText>
            <View style={styles.donutRow}>
              <DonutChart
                segments={[
                  { value: counts.graded, color: colors.success, label: 'Đã chấm' },
                  { value: counts.submitted, color: colors.info, label: 'Chờ chấm' },
                  { value: counts.open, color: colors.warning, label: 'Chưa nộp' },
                  { value: counts.overdue, color: colors.danger, label: 'Quá hạn' },
                ]}
                centerValue={String(overview.items.length)}
                centerLabel="bài tập"
              />
              <View style={styles.legend}>
                {[
                  { label: 'Đã chấm', value: counts.graded, color: colors.success },
                  { label: 'Đã nộp, chờ chấm', value: counts.submitted, color: colors.info },
                  { label: 'Chưa nộp', value: counts.open, color: colors.warning },
                  { label: 'Quá hạn', value: counts.overdue, color: colors.danger },
                ].map(l => (
                  <View key={l.label} style={styles.legendRow}>
                    <View style={[styles.legendDot, { backgroundColor: l.color }]} />
                    <AppText variant="caption" secondary style={styles.flex}>
                      {l.label}
                    </AppText>
                    <AppText variant="captionStrong">{l.value}</AppText>
                  </View>
                ))}
              </View>
            </View>
          </Card>
        ) : null}

        <SectionHeader
          title="Hạn nộp sắp tới"
          actionLabel="Xem tất cả"
          onAction={() => navigation.navigate('UpcomingDeadlines')}
        />
        {overview.isLoading ? (
          <ListSkeleton rows={3} />
        ) : upcoming.length === 0 ? (
          <EmptyState compact icon={ClipboardCheck} title="Không có bài sắp đến hạn" description="Bạn đã hoàn thành các bài đang mở." />
        ) : (
          <Card padded={false}>
            {upcoming.map((item, index) => {
              const h = hoursUntil(item.dueDate);
              const tone = h <= 24 ? 'danger' : h <= 72 ? 'warning' : 'info';
              return (
                <View key={item._id}>
                  {index > 0 ? <Divider /> : null}
                  <Card
                    flat
                    onPress={() => navigation.navigate('AssignmentSubmit', { courseId: item.course._id, assignmentId: item._id })}
                    accessibilityLabel={`${item.title}, ${formatDeadline(item.dueDate)}`}>
                    <View style={styles.rowTop}>
                      <View style={styles.flex}>
                        <AppText variant="bodyStrong" numberOfLines={2}>
                          {item.title}
                        </AppText>
                        <AppText variant="caption" secondary numberOfLines={1}>
                          {item.course.courseName}
                        </AppText>
                      </View>
                      <Badge label={formatDeadline(item.dueDate)} tone={tone} icon={CalendarClock} />
                    </View>
                  </Card>
                </View>
              );
            })}
          </Card>
        )}

        <SectionHeader title="Điểm số gần đây" actionLabel="Bảng điểm" onAction={() => navigation.navigate('GradeOverview')} />
        {overview.isLoading ? (
          <ListSkeleton rows={2} />
        ) : recentGrades.length === 0 ? (
          <EmptyState compact icon={Star} title="Chưa có điểm" description="Điểm sẽ xuất hiện khi bài nộp được chấm." />
        ) : (
          <Card padded={false}>
            {recentGrades.map((submission, index) => {
              const assignment = assignmentOf(submission);
              const assignmentId = idOf(submission.assignment as string);
              const courseId = idOf(courseOfAssignment(assignment) ?? (assignment?.courseId as string) ?? '');
              const course = courseById[courseId];
              const label = scoreLabel(submission.score);
              return (
                <View key={submission._id}>
                  {index > 0 ? <Divider /> : null}
                  <Card
                    flat
                    onPress={() => courseId && navigation.navigate('AssignmentResult', { courseId, assignmentId })}
                    accessibilityLabel={`${assignment?.title ?? 'Bài tập'}, ${formatScore(submission.score)} điểm`}>
                    <View style={styles.rowTop}>
                      <View style={styles.flex}>
                        <AppText variant="bodyStrong" numberOfLines={1}>
                          {assignment?.title ?? 'Bài tập'}
                        </AppText>
                        <AppText variant="caption" secondary numberOfLines={1}>
                          {course?.courseName ?? 'Môn học'}
                        </AppText>
                      </View>
                      <View style={styles.score}>
                        <AppText variant="h2" color={colors.primary}>
                          {formatScore(submission.score)}
                        </AppText>
                        <Badge label={label.label} tone={label.tone} />
                      </View>
                    </View>
                  </Card>
                </View>
              );
            })}
          </Card>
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
  donutRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, marginTop: spacing.md },
  legend: { flex: 1, gap: spacing.sm },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  score: { alignItems: 'flex-end', gap: 2 },
});
