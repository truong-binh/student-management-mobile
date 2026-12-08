import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { ChartColumn, Star, Trophy } from 'lucide-react-native';
import { AppText } from '../../components/ui/AppText';
import { Badge } from '../../components/ui/Badge';
import { StatTile } from '../../components/ui/Blocks';
import { Card } from '../../components/ui/Card';
import { ChipGroup, SearchBar } from '../../components/ui/Controls';
import { EmptyState, ErrorState, ListSkeleton } from '../../components/ui/States';
import { useStudentOverview } from '../../hooks/overview';
import type { AppScreenProps } from '../../navigation/types';
import { colors, spacing } from '../../theme';
import { dayjs, formatDate } from '../../utils/date';
import { assignmentOf, courseOfAssignment, idOf } from '../../utils/entity';
import { average, formatScore, scoreLabel } from '../../utils/grade';
import { normalizeSearch } from '../../utils/text';


/** Bảng điểm các bài đã chấm — tương ứng trang Web "Bảng điểm" (GradeOverview). */
export function GradeOverviewScreen({ navigation }: AppScreenProps<'GradeOverview'>) {
  const overview = useStudentOverview();
  const [keyword, setKeyword] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  const rows = useMemo(() => {
    const courseById: Record<string, { courseName: string; courseCode: string }> = {};
    overview.courses.forEach(c => (courseById[c._id] = c));
    return overview.gradedSubmissions
      .map(s => {
        const assignment = assignmentOf(s);
        const course = courseOfAssignment(assignment);
        const courseId = course?._id ?? idOf((assignment?.courseId as string) ?? '');
        const known = courseById[courseId];
        return {
          id: s._id,
          assignmentId: idOf(s.assignment as string),
          courseId,
          courseName: known?.courseName ?? course?.courseName ?? 'Môn học',
          courseCode: known?.courseCode ?? course?.courseCode ?? '',
          title: assignment?.title ?? 'Bài tập',
          score: s.score as number,
          maxScore: assignment?.maxScore ?? 10,
          gradedAt: s.gradedAt ?? s.updatedAt ?? s.createdAt,
          appeal: s.feedbackStatus,
        };
      })
      .sort((a, b) => dayjs(b.gradedAt).valueOf() - dayjs(a.gradedAt).valueOf());
  }, [overview.gradedSubmissions, overview.courses]);

  const courseOptions = useMemo(() => {
    const seen = new Map<string, string>();
    rows.forEach(r => r.courseId && seen.set(r.courseId, r.courseCode || r.courseName));
    return [{ value: 'all', label: 'Tất cả môn' }, ...Array.from(seen, ([value, label]) => ({ value, label }))];
  }, [rows]);

  const filtered = useMemo(() => {
    const q = normalizeSearch(keyword.trim());
    return rows.filter(
      r =>
        (courseFilter === 'all' || r.courseId === courseFilter) &&
        (!q || normalizeSearch(`${r.title} ${r.courseName}`).includes(q)),
    );
  }, [rows, keyword, courseFilter]);

  const avg = average(filtered.map(r => r.score));
  const highest = filtered.length ? Math.max(...filtered.map(r => r.score)) : null;

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await overview.refetch();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <FlatList
      style={styles.root}
      data={filtered}
      keyExtractor={item => item.id}
      contentContainerStyle={styles.list}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
      }
      ListHeaderComponent={
        <View style={styles.header}>
          <View style={styles.tiles}>
            <StatTile label="Điểm TB" value={avg === null ? '—' : avg.toFixed(2)} icon={Star} tone="primary" />
            <StatTile label="Cao nhất" value={highest === null ? '—' : formatScore(highest)} icon={Trophy} tone="warning" />
            <StatTile label="Đã chấm" value={filtered.length} icon={ChartColumn} tone="success" />
          </View>
          <SearchBar value={keyword} onChangeText={setKeyword} placeholder="Tìm bài tập hoặc môn học" />
          {courseOptions.length > 2 ? <ChipGroup value={courseFilter} onChange={setCourseFilter} options={courseOptions} /> : null}
          {overview.isLoading ? <ListSkeleton rows={4} /> : null}
          {overview.error ? <ErrorState error={overview.error} onRetry={overview.refetch} compact /> : null}
        </View>
      }
      ListEmptyComponent={
        overview.isLoading || overview.error ? null : (
          <EmptyState
            icon={Star}
            title={rows.length ? 'Không có kết quả phù hợp' : 'Chưa có bài nào được chấm'}
            description="Điểm sẽ xuất hiện khi giảng viên hoặc AI chấm bài nộp của bạn."
          />
        )
      }
      renderItem={({ item }) => {
        const label = scoreLabel(item.score);
        return (
          <Card
            onPress={() =>
              item.courseId && navigation.navigate('AssignmentResult', { courseId: item.courseId, assignmentId: item.assignmentId })
            }
            accessibilityLabel={`${item.title}, ${formatScore(item.score)} trên ${item.maxScore} điểm`}>
            <View style={styles.row}>
              <View style={styles.flex}>
                <AppText variant="captionStrong" color={colors.primary} numberOfLines={1}>
                  {item.courseName}
                </AppText>
                <AppText variant="bodyStrong" numberOfLines={2}>
                  {item.title}
                </AppText>
                <View style={styles.meta}>
                  <AppText variant="small" muted>
                    Chấm ngày {formatDate(item.gradedAt)}
                  </AppText>
                  {item.appeal === 'PENDING' ? <Badge label="Đang phúc khảo" tone="warning" /> : null}
                  {item.appeal === 'RESOLVED' ? <Badge label="Đã phúc khảo" tone="success" /> : null}
                </View>
              </View>
              <View style={styles.score}>
                <AppText variant="h2" color={colors.primary}>
                  {formatScore(item.score)}
                  <AppText variant="caption" muted>
                    /{item.maxScore}
                  </AppText>
                </AppText>
                <Badge label={label.label} tone={label.tone} />
              </View>
            </View>
          </Card>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  list: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl },
  header: { gap: spacing.md },
  tiles: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs, flexWrap: 'wrap' },
  score: { alignItems: 'flex-end', gap: 4 },
});
