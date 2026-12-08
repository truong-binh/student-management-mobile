import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { CalendarClock, ClipboardCheck, Clock, Hourglass } from 'lucide-react-native';
import { AppText } from '../../components/ui/AppText';
import { Badge } from '../../components/ui/Badge';
import { StatTile } from '../../components/ui/Blocks';
import { Card } from '../../components/ui/Card';
import { ChipGroup, SearchBar } from '../../components/ui/Controls';
import { EmptyState, ErrorState, ListSkeleton } from '../../components/ui/States';
import { useStudentOverview } from '../../hooks/overview';
import type { AppScreenProps } from '../../navigation/types';
import { colors, spacing } from '../../theme';
import { dayjs, formatDateTime, formatDeadline, hoursUntil } from '../../utils/date';
import { normalizeSearch } from '../../utils/text';

type TimeFilter = 'all' | '24h' | '3d' | '7d';
const LIMIT_HOURS: Record<TimeFilter, number> = { all: Infinity, '24h': 24, '3d': 72, '7d': 168 };


/** Bài chưa nộp và chưa quá hạn, sắp xếp theo hạn gần nhất — giống trang Web "Hạn nộp sắp tới". */
export function UpcomingDeadlinesScreen({ navigation }: AppScreenProps<'UpcomingDeadlines'>) {
  const overview = useStudentOverview();
  const [keyword, setKeyword] = useState('');
  const [filter, setFilter] = useState<TimeFilter>('all');
  const [refreshing, setRefreshing] = useState(false);

  const upcoming = useMemo(
    () =>
      overview.items
        .filter(i => i.state === 'open')
        .sort((a, b) => dayjs(a.dueDate).valueOf() - dayjs(b.dueDate).valueOf()),
    [overview.items],
  );
  const overdue = overview.items.filter(i => i.state === 'overdue').length;

  const stats = useMemo(
    () => ({
      total: upcoming.length,
      in24h: upcoming.filter(a => hoursUntil(a.dueDate) <= 24).length,
      in7d: upcoming.filter(a => hoursUntil(a.dueDate) <= 168).length,
    }),
    [upcoming],
  );

  const filtered = useMemo(() => {
    const q = normalizeSearch(keyword.trim());
    return upcoming.filter(a => {
      if (q && !normalizeSearch(`${a.title} ${a.course.courseName}`).includes(q)) {
        return false;
      }
      return hoursUntil(a.dueDate) <= LIMIT_HOURS[filter];
    });
  }, [upcoming, keyword, filter]);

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
      keyExtractor={item => item._id}
      contentContainerStyle={styles.list}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
      }
      ListHeaderComponent={
        <View style={styles.header}>
          <View style={styles.tiles}>
            <StatTile label="Chưa nộp" value={stats.total} icon={ClipboardCheck} tone="primary" />
            <StatTile label="Trong 24 giờ" value={stats.in24h} icon={Hourglass} tone="danger" />
            <StatTile label="Trong 7 ngày" value={stats.in7d} icon={CalendarClock} tone="warning" />
          </View>
          {overdue > 0 ? (
            <AppText variant="caption" color={colors.danger}>
              Có {overdue} bài đã quá hạn mà chưa nộp — xem trong từng lớp học.
            </AppText>
          ) : null}
          <SearchBar value={keyword} onChangeText={setKeyword} placeholder="Tìm bài tập hoặc môn học" />
          <ChipGroup<TimeFilter>
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'Toàn bộ' },
              { value: '24h', label: '24 giờ' },
              { value: '3d', label: '3 ngày' },
              { value: '7d', label: '7 ngày' },
            ]}
          />
          {overview.isLoading ? <ListSkeleton rows={4} /> : null}
          {overview.error ? <ErrorState error={overview.error} onRetry={overview.refetch} compact /> : null}
        </View>
      }
      ListEmptyComponent={
        overview.isLoading || overview.error ? null : (
          <EmptyState
            icon={ClipboardCheck}
            title={upcoming.length ? 'Không có bài phù hợp bộ lọc' : 'Không còn bài tập cần nộp'}
            description={upcoming.length ? 'Thử đổi từ khóa hoặc khoảng thời gian.' : 'Bạn đã nộp tất cả bài tập đang mở.'}
          />
        )
      }
      renderItem={({ item }) => {
        const h = hoursUntil(item.dueDate);
        const tone = h <= 24 ? 'danger' : h <= 72 ? 'warning' : 'info';
        return (
          <Card
            onPress={() => navigation.navigate('AssignmentSubmit', { courseId: item.course._id, assignmentId: item._id })}
            accessibilityLabel={`${item.title}, ${item.course.courseName}, ${formatDeadline(item.dueDate)}`}>
            <View style={styles.row}>
              <View style={styles.flex}>
                <AppText variant="captionStrong" color={colors.primary}>
                  {item.course.courseCode} · {item.course.courseName}
                </AppText>
                <AppText variant="bodyStrong" numberOfLines={2} style={styles.title}>
                  {item.title}
                </AppText>
                <View style={styles.meta}>
                  <Clock size={13} color={colors.textMuted} />
                  <AppText variant="small" secondary>
                    Hạn: {formatDateTime(item.dueDate)} · Tối đa {item.maxScore} điểm
                  </AppText>
                </View>
              </View>
              <Badge label={formatDeadline(item.dueDate)} tone={tone} />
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
  row: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  title: { marginTop: 2 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.xs },
});
