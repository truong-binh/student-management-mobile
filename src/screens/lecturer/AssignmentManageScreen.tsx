import React, { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, Download, MessageSquareReply, SquarePen, Trash2, Trophy, UserX, Users } from 'lucide-react-native';
import { assignmentsApi, submissionsApi } from '../../api/assignments';
import { FileTile } from '../../components/FileViews';
import { AppText } from '../../components/ui/AppText';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { InfoRow, StatTile } from '../../components/ui/Blocks';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ChipGroup, SearchBar } from '../../components/ui/Controls';
import { Divider, Screen } from '../../components/ui/Layout';
import { EmptyState, ErrorState, ListSkeleton, LoadingView } from '../../components/ui/States';
import { APPEAL_LECTURER_LABELS } from '../../constants';
import { qk, useAssignment, useCourse, useStudentCounts } from '../../hooks/queries';
import { openExternalUrl } from '../../services/files';
import type { AppScreenProps } from '../../navigation/types';
import type { Submission } from '../../types/models';
import { colors, spacing } from '../../theme';
import { dayjs, formatDateTime, relativeDeadline } from '../../utils/date';
import { studentOf } from '../../utils/entity';
import { formatScore, isGraded } from '../../utils/grade';
import { normalizeSearch } from '../../utils/text';
import { toast } from '../../utils/toast';

type View_ = 'submitted' | 'missing' | 'appeals';

export function AssignmentManageScreen({ route, navigation }: AppScreenProps<'AssignmentManage'>) {
  const { courseId, assignmentId } = route.params;
  const queryClient = useQueryClient();
  const assignment = useAssignment(assignmentId);
  const course = useCourse(courseId);
  const counts = useStudentCounts([courseId]);
  const submissions = useQuery({ queryKey: qk.submissions(assignmentId), queryFn: () => submissionsApi.byAssignment(assignmentId) });
  const missing = useQuery({ queryKey: qk.notSubmitted(assignmentId), queryFn: () => submissionsApi.notSubmitted(assignmentId) });
  const [view, setView] = useState<View_>('submitted');
  const [keyword, setKeyword] = useState('');

  const remove = useMutation({
    mutationFn: () => assignmentsApi.remove(assignmentId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: qk.courseAssignments(courseId) });
      toast.success('Đã xóa bài tập');
      navigation.goBack();
    },
    onError: e => toast.error(e, 'Xóa bài tập thất bại'),
  });

  const list = useMemo(() => submissions.data ?? [], [submissions.data]);
  const graded = list.filter(isGraded).length;
  const appeals = useMemo(() => list.filter(s => s.feedbackStatus && s.feedbackStatus !== 'NONE'), [list]);
  const pendingAppeals = appeals.filter(s => s.feedbackStatus === 'PENDING').length;
  const total = counts.counts[courseId] ?? 0;

  const filteredSubmissions = useMemo(() => {
    const source = view === 'appeals' ? appeals : list;
    const q = normalizeSearch(keyword.trim());
    return source
      .filter(s => {
        const st = studentOf(s);
        return !q || normalizeSearch(`${st?.fullName ?? ''} ${st?.userCode ?? ''}`).includes(q);
      })
      .sort((a, b) =>
        view === 'appeals'
          ? (a.feedbackStatus === 'PENDING' ? -1 : 1) - (b.feedbackStatus === 'PENDING' ? -1 : 1)
          : dayjs(b.submittedAt ?? b.createdAt).valueOf() - dayjs(a.submittedAt ?? a.createdAt).valueOf(),
      );
  }, [view, appeals, list, keyword]);

  const filteredMissing = useMemo(() => {
    const q = normalizeSearch(keyword.trim());
    return (missing.data ?? []).filter(s => !q || normalizeSearch(`${s.fullName ?? ''} ${s.userCode ?? ''}`).includes(q));
  }, [missing.data, keyword]);

  if (assignment.isLoading) {
    return <LoadingView />;
  }
  if (assignment.error || !assignment.data) {
    return <ErrorState error={assignment.error} onRetry={() => assignment.refetch()} />;
  }
  const a = assignment.data;
  const open = dayjs(a.dueDate).isAfter(dayjs());
  const relative = relativeDeadline(a.dueDate);

  const confirmDelete = () =>
    Alert.alert('Xóa bài tập?', `"${a.title}" và toàn bộ bài nộp liên quan có thể bị ảnh hưởng. Không thể hoàn tác.`, [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: () => remove.mutate() },
    ]);

  return (
    <Screen
      refreshing={submissions.isRefetching}
      onRefresh={() => {
        assignment.refetch();
        submissions.refetch();
        missing.refetch();
      }}>
      <Card>
        <AppText variant="captionStrong" color={colors.primary}>
          {course.data ? `${course.data.courseCode} · ${course.data.courseName}` : ''}
        </AppText>
        <AppText variant="h2" style={styles.title}>
          {a.title}
        </AppText>
        <InfoRow label="Hạn nộp" value={`${formatDateTime(a.dueDate)}${relative ? ` (${relative})` : ''}`} icon={Clock} />
        <InfoRow label="Điểm tối đa" value={String(a.maxScore)} icon={Trophy} />
        <View style={styles.badges}>
          <Badge label={open ? 'Đang mở' : 'Đã đóng'} tone={open ? 'success' : 'neutral'} />
        </View>
        {a.description ? (
          <AppText variant="caption" secondary style={styles.desc} numberOfLines={6}>
            {a.description}
          </AppText>
        ) : null}
        {a.fileUrl ? <FileTile name="" url={a.fileUrl} meta="Tệp đề bài" /> : null}
        <View style={styles.actions}>
          <Button
            title="Sửa"
            icon={SquarePen}
            variant="secondary"
            size="sm"
            style={styles.flex}
            onPress={() => navigation.navigate('AssignmentForm', { courseId, assignmentId })}
          />
          <Button title="Xóa" icon={Trash2} variant="dangerOutline" size="sm" style={styles.flex} loading={remove.isPending} onPress={confirmDelete} />
        </View>
      </Card>

      <View style={styles.tiles}>
        <StatTile label="Đã nộp" value={`${list.length}/${total}`} icon={Users} />
        <StatTile label="Đã chấm" value={graded} icon={Trophy} />
        <StatTile label="Phúc khảo chờ" value={pendingAppeals} icon={MessageSquareReply} />
      </View>

      <ChipGroup<View_>
        value={view}
        onChange={setView}
        options={[
          { value: 'submitted', label: 'Đã nộp', count: list.length },
          { value: 'missing', label: 'Chưa nộp', count: missing.data?.length ?? 0 },
          { value: 'appeals', label: 'Phúc khảo', count: appeals.length },
        ]}
      />
      <SearchBar value={keyword} onChangeText={setKeyword} placeholder="Tìm theo tên hoặc mã SV" />

      {view === 'missing' ? (
        missing.isLoading ? (
          <ListSkeleton rows={4} />
        ) : missing.error ? (
          <ErrorState error={missing.error} onRetry={() => missing.refetch()} compact />
        ) : filteredMissing.length === 0 ? (
          <EmptyState compact icon={UserX} title="Tất cả sinh viên đã nộp bài" />
        ) : (
          <Card padded={false}>
            {filteredMissing.map((s, index) => (
              <View key={s._id}>
                {index > 0 ? <Divider /> : null}
                <View style={[styles.row, styles.padded]}>
                  <Avatar name={s.fullName} size={34} />
                  <View style={styles.flex}>
                    <AppText variant="bodyStrong">{s.fullName ?? '—'}</AppText>
                    <AppText variant="caption" secondary>
                      {s.userCode} · {s.email}
                    </AppText>
                  </View>
                  <Badge label={open ? 'Chưa nộp' : 'Không nộp'} tone={open ? 'warning' : 'danger'} />
                </View>
              </View>
            ))}
          </Card>
        )
      ) : submissions.isLoading ? (
        <ListSkeleton rows={4} />
      ) : submissions.error ? (
        <ErrorState error={submissions.error} onRetry={() => submissions.refetch()} compact />
      ) : filteredSubmissions.length === 0 ? (
        <EmptyState
          compact
          icon={view === 'appeals' ? MessageSquareReply : Users}
          title={view === 'appeals' ? 'Chưa có phúc khảo' : 'Chưa có bài nộp'}
        />
      ) : (
        <Card padded={false}>
          {filteredSubmissions.map((s, index) => {
            const st = studentOf(s);
            const done = isGraded(s);
            const appeal = s.feedbackStatus ?? 'NONE';
            return (
              <View key={s._id}>
                {index > 0 ? <Divider /> : null}
                <Card
                  flat
                  onPress={() => navigation.navigate('SubmissionReview', { submissionId: s._id })}
                  accessibilityLabel={`Bài của ${st?.fullName ?? 'sinh viên'}, ${done ? `${formatScore(s.score)} điểm` : 'chưa chấm'}`}>
                  <View style={styles.row}>
                    <Avatar name={st?.fullName} size={34} />
                    <View style={styles.flex}>
                      <AppText variant="bodyStrong" numberOfLines={1}>
                        {st?.fullName ?? '—'}
                      </AppText>
                      <AppText variant="caption" secondary numberOfLines={1}>
                        {st?.userCode} · {formatDateTime(s.submittedAt ?? s.createdAt)}
                      </AppText>
                      <View style={styles.badgesRow}>
                        {view === 'appeals' || appeal !== 'NONE' ? (
                          <Badge label={APPEAL_LECTURER_LABELS[appeal].label} tone={APPEAL_LECTURER_LABELS[appeal].tone} />
                        ) : null}
                        {s.status === 'LATE' ? <Badge label="Nộp muộn" tone="danger" /> : null}
                      </View>
                      {appeal !== 'NONE' && s.studentFeedback?.content ? (
                        <AppText variant="small" secondary numberOfLines={2} style={styles.appealSnippet}>
                          “{s.studentFeedback.content}”
                        </AppText>
                      ) : null}
                    </View>
                    {done ? (
                      <AppText variant="h3" color={colors.primary}>
                        {formatScore(s.score)}
                      </AppText>
                    ) : (
                      <Badge label="Chưa chấm" tone="warning" />
                    )}
                    {submissionFiles(s).length ? (
                      <Pressable
                        hitSlop={10}
                        style={styles.download}
                        accessibilityRole="button"
                        accessibilityLabel={`Tải bài của ${st?.fullName ?? 'sinh viên'}`}
                        onPress={() => downloadSubmission(s, () => navigation.navigate('SubmissionReview', { submissionId: s._id }))}>
                        <Download size={18} color={colors.primary} />
                      </Pressable>
                    ) : null}
                  </View>
                </Card>
              </View>
            );
          })}
        </Card>
      )}
    </Screen>
  );
}

function submissionFiles(s: Submission) {
  return s.files?.length ? s.files : s.fileUrl ? [{ fileUrl: s.fileUrl, fileName: s.fileName }] : [];
}

/** Tải trực tiếp bài nộp ngay trên danh sách (như nút tải ở từng dòng trên Web). */
function downloadSubmission(s: Submission, showAll: () => void) {
  const files = submissionFiles(s);
  const open = (url: string) => openExternalUrl(url).catch(error => toast.error(error, 'Không tải được bài nộp'));
  if (files.length === 1) {
    open(files[0].fileUrl);
    return;
  }
  // Android chỉ hiện tối đa 3 nút trong hộp thoại → nhiều tệp thì mở trang bài nộp để chọn
  const buttons =
    files.length === 2
      ? files.map((f, i) => ({ text: f.fileName || `Tệp ${i + 1}`, onPress: () => open(f.fileUrl) }))
      : [
          { text: files[0].fileName || 'Tệp 1', onPress: () => open(files[0].fileUrl) },
          { text: `Xem cả ${files.length} tệp`, onPress: showAll },
        ];
  Alert.alert('Chọn tệp để tải', undefined, [...buttons, { text: 'Hủy', style: 'cancel' as const }]);
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  title: { marginTop: 2, marginBottom: spacing.sm },
  badges: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  desc: { marginVertical: spacing.md },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  tiles: { flexDirection: 'row', gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xs },
  padded: { padding: spacing.lg },
  badgesRow: { flexDirection: 'row', gap: spacing.xs, marginTop: 4, flexWrap: 'wrap' },
  appealSnippet: { marginTop: 4, fontStyle: 'italic' },
  download: { padding: 4 },
});
