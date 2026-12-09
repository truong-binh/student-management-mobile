import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { CircleCheck, Hourglass, MessageSquareReply } from 'lucide-react-native';
import { AppText } from '../../components/ui/AppText';
import { Badge } from '../../components/ui/Badge';
import { StatTile } from '../../components/ui/Blocks';
import { Card } from '../../components/ui/Card';
import { ChipGroup, SearchBar } from '../../components/ui/Controls';
import { EmptyState, ErrorState, ListSkeleton } from '../../components/ui/States';
import { APPEAL_STUDENT_LABELS } from '../../constants';
import { useMySubmissions } from '../../hooks/queries';
import type { AppScreenProps } from '../../navigation/types';
import { colors, spacing } from '../../theme';
import type { FeedbackStatus } from '../../types/models';
import { dayjs, formatDateTime } from '../../utils/date';
import { assignmentOf, courseOfAssignment, idOf } from '../../utils/entity';
import { formatScore } from '../../utils/grade';
import { normalizeSearch } from '../../utils/text';

type Filter = 'all' | Exclude<FeedbackStatus, 'NONE'>;

/** Danh sách yêu cầu phúc khảo của sinh viên — tương ứng trang Web "Phản hồi". */
export function MyAppealsScreen({ navigation }: AppScreenProps<'MyAppeals'>) {
  const query = useMySubmissions();
  const [filter, setFilter] = useState<Filter>('all');
  const [keyword, setKeyword] = useState('');

  const appeals = useMemo(
    () =>
      (query.data ?? [])
        .filter(s => s.feedbackStatus && s.feedbackStatus !== 'NONE')
        .sort(
          (a, b) =>
            dayjs(b.studentFeedback?.submittedAt ?? b.updatedAt).valueOf() -
            dayjs(a.studentFeedback?.submittedAt ?? a.updatedAt).valueOf(),
        ),
    [query.data],
  );
  const pending = appeals.filter(a => a.feedbackStatus === 'PENDING').length;
  const resolved = appeals.filter(a => a.feedbackStatus === 'RESOLVED').length;

  const filtered = useMemo(() => {
    const q = normalizeSearch(keyword.trim());
    return appeals.filter(s => {
      if (filter !== 'all' && s.feedbackStatus !== filter) {
        return false;
      }
      if (!q) {
        return true;
      }
      const a = assignmentOf(s);
      const c = courseOfAssignment(a);
      return normalizeSearch(`${a?.title ?? ''} ${c?.courseName ?? ''} ${s.studentFeedback?.content ?? ''}`).includes(q);
    });
  }, [appeals, filter, keyword]);

  return (
    <FlatList
      style={styles.root}
      data={filtered}
      keyExtractor={item => item._id}
      contentContainerStyle={styles.list}
      refreshControl={
        <RefreshControl refreshing={query.isRefetching} onRefresh={() => query.refetch()} colors={[colors.primary]} tintColor={colors.primary} />
      }
      ListHeaderComponent={
        <View style={styles.header}>
          <View style={styles.tiles}>
            <StatTile label="Đang xử lý" value={pending} icon={Hourglass} tone="warning" />
            <StatTile label="Đã giải quyết" value={resolved} icon={CircleCheck} tone="success" />
          </View>
          <SearchBar value={keyword} onChangeText={setKeyword} placeholder="Tìm theo bài tập, môn học, nội dung" />
          <ChipGroup<Filter>
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'Tất cả', count: appeals.length },
              { value: 'PENDING', label: 'Đang xử lý', count: pending },
              { value: 'RESOLVED', label: 'Đã giải quyết', count: resolved },
            ]}
          />
          {query.isLoading ? <ListSkeleton rows={3} /> : null}
          {query.error ? <ErrorState error={query.error} onRetry={() => query.refetch()} compact /> : null}
        </View>
      }
      ListEmptyComponent={
        query.isLoading || query.error ? null : (
          <EmptyState
            icon={MessageSquareReply}
            title="Chưa có yêu cầu phúc khảo"
            description="Bạn có thể gửi phúc khảo từ màn hình kết quả của bài đã chấm."
          />
        )
      }
      renderItem={({ item }) => {
        const a = assignmentOf(item);
        const c = courseOfAssignment(a);
        const status = item.feedbackStatus as Exclude<FeedbackStatus, 'NONE'>;
        const courseId = c?._id ?? idOf((a?.courseId as string) ?? '');
        const assignmentId = idOf(item.assignment as string);
        return (
          <Card
            onPress={() => courseId && navigation.navigate('GradeAppeal', { courseId, assignmentId })}
            accessibilityLabel={`${a?.title ?? 'Bài tập'}, ${APPEAL_STUDENT_LABELS[status].label}`}>
            <View style={styles.row}>
              <View style={styles.flex}>
                <AppText variant="captionStrong" color={colors.primary} numberOfLines={1}>
                  {c?.courseName ?? 'Môn học'}
                </AppText>
                <AppText variant="bodyStrong" numberOfLines={2}>
                  {a?.title ?? 'Bài tập'}
                </AppText>
              </View>
              <Badge label={APPEAL_STUDENT_LABELS[status].label} tone={APPEAL_STUDENT_LABELS[status].tone} />
            </View>
            <AppText variant="caption" secondary numberOfLines={2} style={styles.content}>
              “{item.studentFeedback?.content}”
            </AppText>
            <AppText variant="small" muted>
              Điểm {formatScore(item.score)} · Gửi {formatDateTime(item.studentFeedback?.submittedAt)}
            </AppText>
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
  tiles: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  content: { marginVertical: spacing.sm },
});
