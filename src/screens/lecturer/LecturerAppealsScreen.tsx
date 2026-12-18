import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { CircleCheck, Hourglass, MessageSquareReply } from 'lucide-react-native';
import { AppText } from '../../components/ui/AppText';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { StatTile } from '../../components/ui/Blocks';
import { Card } from '../../components/ui/Card';
import { ChipGroup, SearchBar } from '../../components/ui/Controls';
import { EmptyState, ErrorState, ListSkeleton } from '../../components/ui/States';
import { APPEAL_LECTURER_LABELS } from '../../constants';
import { useLecturerOverview } from '../../hooks/overview';
import type { AppScreenProps } from '../../navigation/types';
import { colors, spacing } from '../../theme';
import type { FeedbackStatus, Submission } from '../../types/models';
import { dayjs, formatRelative } from '../../utils/date';
import { studentOf } from '../../utils/entity';
import { formatScore } from '../../utils/grade';
import { normalizeSearch } from '../../utils/text';
import type { AssignmentWithCourse } from '../../hooks/queries';

type Filter = 'all' | Exclude<FeedbackStatus, 'NONE'>;
interface AppealRow {
  submission: Submission;
  assignment: AssignmentWithCourse;
}

/** Tất cả phúc khảo của các lớp GV phụ trách — tương ứng trang Web "Phản hồi" của giảng viên. */
export function LecturerAppealsScreen({ navigation }: AppScreenProps<'LecturerAppeals'>) {
  const overview = useLecturerOverview();
  const [filter, setFilter] = useState<Filter>('PENDING');
  const [courseFilter, setCourseFilter] = useState('all');
  const [assignmentFilter, setAssignmentFilter] = useState('all');
  const [keyword, setKeyword] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const rows = useMemo<AppealRow[]>(() => {
    const out: AppealRow[] = [];
    overview.assignments.forEach(a =>
      (overview.submissionsByAssignment[a._id] ?? []).forEach(s => {
        if (s.feedbackStatus && s.feedbackStatus !== 'NONE') {
          out.push({ submission: s, assignment: a });
        }
      }),
    );
    return out.sort(
      (x, y) =>
        dayjs(y.submission.studentFeedback?.submittedAt).valueOf() - dayjs(x.submission.studentFeedback?.submittedAt).valueOf(),
    );
  }, [overview.assignments, overview.submissionsByAssignment]);

  const pending = rows.filter(r => r.submission.feedbackStatus === 'PENDING').length;
  const resolved = rows.length - pending;

  const filtered = useMemo(() => {
    const q = normalizeSearch(keyword.trim());
    return rows.filter(r => {
      if (filter !== 'all' && r.submission.feedbackStatus !== filter) {
        return false;
      }
      if (courseFilter !== 'all' && r.assignment.course._id !== courseFilter) {
        return false;
      }
      if (assignmentFilter !== 'all' && r.assignment._id !== assignmentFilter) {
        return false;
      }
      const st = studentOf(r.submission);
      return (
        !q ||
        normalizeSearch(`${st?.fullName ?? ''} ${st?.userCode ?? ''} ${r.assignment.title} ${r.submission.studentFeedback?.content ?? ''}`).includes(q)
      );
    });
  }, [rows, filter, courseFilter, assignmentFilter, keyword]);

  // Lọc theo bài tập (như Web): chỉ các bài của lớp đang chọn có phúc khảo
  const assignmentOptions = useMemo(() => {
    const seen = new Map<string, string>();
    rows.forEach(r => {
      if (courseFilter === 'all' || r.assignment.course._id === courseFilter) {
        seen.set(r.assignment._id, r.assignment.title);
      }
    });
    return [...seen].map(([value, label]) => ({ value, label }));
  }, [rows, courseFilter]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await overview.refetch();
    } finally {
      setRefreshing(false);
    }
  };

  const loading = overview.isLoading || overview.isLoadingDetails;

  return (
    <FlatList
      style={styles.root}
      data={filtered}
      keyExtractor={item => item.submission._id}
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />}
      ListHeaderComponent={
        <View style={styles.header}>
          <View style={styles.tiles}>
            <StatTile label="Chưa trả lời" value={pending} icon={Hourglass} />
            <StatTile label="Đã trả lời" value={resolved} icon={CircleCheck} />
          </View>
          <SearchBar value={keyword} onChangeText={setKeyword} placeholder="Tìm sinh viên, bài tập, nội dung" />
          <ChipGroup<Filter>
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'PENDING', label: 'Chưa trả lời', count: pending },
              { value: 'RESOLVED', label: 'Đã trả lời', count: resolved },
              { value: 'all', label: 'Tất cả', count: rows.length },
            ]}
          />
          {overview.courses.length > 1 ? (
            <ChipGroup
              value={courseFilter}
              onChange={v => {
                setCourseFilter(v);
                setAssignmentFilter('all');
              }}
              options={[{ value: 'all', label: 'Tất cả lớp' }, ...overview.courses.map(c => ({ value: c._id, label: c.courseCode }))]}
            />
          ) : null}
          {assignmentOptions.length > 1 ? (
            <ChipGroup
              value={assignmentFilter}
              onChange={setAssignmentFilter}
              options={[{ value: 'all', label: 'Tất cả bài tập' }, ...assignmentOptions]}
            />
          ) : null}
          {loading ? <ListSkeleton rows={4} /> : null}
          {overview.error ? <ErrorState error={overview.error} onRetry={overview.refetch} compact /> : null}
        </View>
      }
      ListEmptyComponent={
        loading || overview.error ? null : (
          <EmptyState
            icon={MessageSquareReply}
            title={filter === 'PENDING' ? 'Không có phúc khảo chờ trả lời' : 'Chưa có phúc khảo'}
            description="Yêu cầu phúc khảo của sinh viên sẽ hiển thị tại đây."
          />
        )
      }
      renderItem={({ item }) => {
        const st = studentOf(item.submission);
        const status = item.submission.feedbackStatus as Exclude<FeedbackStatus, 'NONE'>;
        return (
          <Card
            onPress={() => navigation.navigate('SubmissionReview', { submissionId: item.submission._id })}
            accessibilityLabel={`Phúc khảo của ${st?.fullName ?? 'sinh viên'}, ${APPEAL_LECTURER_LABELS[status].label}`}>
            <View style={styles.row}>
              <Avatar name={st?.fullName} size={36} />
              <View style={styles.flex}>
                <AppText variant="bodyStrong" numberOfLines={1}>
                  {st?.fullName ?? '—'} · {st?.userCode}
                </AppText>
                <AppText variant="caption" secondary numberOfLines={1}>
                  {item.assignment.course.courseCode} · {item.assignment.title}
                </AppText>
              </View>
              <Badge label={APPEAL_LECTURER_LABELS[status].label} tone={APPEAL_LECTURER_LABELS[status].tone} />
            </View>
            <AppText variant="caption" numberOfLines={3} style={styles.content}>
              “{item.submission.studentFeedback?.content}”
            </AppText>
            <AppText variant="small" muted>
              Điểm hiện tại {formatScore(item.submission.score)} · {formatRelative(item.submission.studentFeedback?.submittedAt)}
            </AppText>
          </Card>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  list: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl },
  header: { gap: spacing.md },
  tiles: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  content: { marginVertical: spacing.sm, color: colors.text },
});
