import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Calendar, CalendarClock, Clock, MessageSquareReply } from 'lucide-react-native';
import { AIFeedbackView } from '../../components/AIFeedbackView';
import { FileTile, SubmissionFiles } from '../../components/FileViews';
import { AppText } from '../../components/ui/AppText';
import { Badge } from '../../components/ui/Badge';
import { Callout, InfoRow } from '../../components/ui/Blocks';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ProgressBar } from '../../components/ui/Controls';
import { Screen, SectionHeader } from '../../components/ui/Layout';
import { EmptyState, ErrorState, LoadingView } from '../../components/ui/States';
import { APPEAL_STUDENT_LABELS } from '../../constants';
import { useAssignment, useMySubmissions, useSubmissionByAssignment } from '../../hooks/queries';
import type { AppScreenProps } from '../../navigation/types';
import { colors, spacing } from '../../theme';
import { formatDateTime } from '../../utils/date';
import { formatScore, isGraded, scoreLabel } from '../../utils/grade';

export function AssignmentResultScreen({ route, navigation }: AppScreenProps<'AssignmentResult'>) {
  const { courseId, assignmentId } = route.params;
  const assignment = useAssignment(assignmentId);
  const mySubmissions = useMySubmissions();
  const submission = useSubmissionByAssignment(mySubmissions.data)[assignmentId] ?? null;

  if (assignment.isLoading || mySubmissions.isLoading) {
    return <LoadingView />;
  }
  if (assignment.error || mySubmissions.error) {
    return (
      <ErrorState
        error={assignment.error ?? mySubmissions.error}
        onRetry={() => {
          assignment.refetch();
          mySubmissions.refetch();
        }}
      />
    );
  }
  const a = assignment.data;
  if (!a || !submission) {
    return (
      <Screen>
        <EmptyState
          title="Bạn chưa nộp bài này"
          description="Hãy nộp bài để nhận kết quả chấm."
          actionLabel="Đến trang nộp bài"
          onAction={() => navigation.replace('AssignmentSubmit', { courseId, assignmentId })}
        />
      </Screen>
    );
  }

  const graded = isGraded(submission);
  const label = scoreLabel(submission.score);
  const ratio = graded && a.maxScore ? (submission.score as number) / a.maxScore : 0;
  const appeal = submission.feedbackStatus ?? 'NONE';

  return (
    <Screen
      refreshing={mySubmissions.isRefetching}
      onRefresh={() => mySubmissions.refetch()}
      footer={
        graded ? (
          <Button
            title={appeal === 'NONE' ? 'Phúc khảo điểm' : 'Xem phúc khảo'}
            icon={MessageSquareReply}
            variant={appeal === 'NONE' ? 'outline' : 'primary'}
            onPress={() => navigation.navigate('GradeAppeal', { courseId, assignmentId })}
            size="lg"
          />
        ) : undefined
      }>
      <Card>
        <AppText variant="h2">{a.title}</AppText>
        <View style={styles.scoreWrap}>
          <AppText variant="caption" secondary>
            Điểm của bạn
          </AppText>
          <AppText variant="display" color={graded ? colors.primary : colors.textMuted} style={styles.score}>
            {graded ? formatScore(submission.score) : '—'}
            <AppText variant="h3" muted>
              /{a.maxScore}
            </AppText>
          </AppText>
          {graded ? <Badge label={label.label} tone={label.tone} /> : <Badge label="Đang chờ chấm" tone="info" />}
        </View>
        {graded ? <ProgressBar value={ratio} tone={label.tone} /> : null}
        <View style={styles.info}>
          <InfoRow label="Nộp lúc" value={formatDateTime(submission.submittedAt ?? submission.createdAt)} icon={Clock} />
          {submission.gradedAt ? <InfoRow label="Chấm lúc" value={formatDateTime(submission.gradedAt)} icon={Calendar} /> : null}
          <InfoRow label="Hạn nộp" value={formatDateTime(a.dueDate)} icon={CalendarClock} />
        </View>
        {appeal !== 'NONE' ? (
          <View style={styles.appeal}>
            <AppText variant="caption" secondary>
              Phúc khảo:
            </AppText>
            <Badge label={APPEAL_STUDENT_LABELS[appeal].label} tone={APPEAL_STUDENT_LABELS[appeal].tone} />
          </View>
        ) : null}
      </Card>

      {a.description || a.fileUrl ? (
        <Card>
          <AppText variant="h3">Thông tin bài tập</AppText>
          {a.description ? (
            <AppText selectable secondary style={styles.desc}>
              {a.description}
            </AppText>
          ) : null}
          {a.fileUrl ? (
            <View style={styles.assignmentFile}>
              <FileTile name="" url={a.fileUrl} meta="Tệp đề bài · chạm để mở hoặc tải về" />
            </View>
          ) : null}
        </Card>
      ) : null}

      <View style={styles.section}>
        <SectionHeader title="Bài đã nộp" />
        <SubmissionFiles files={submission.files} fileUrl={submission.fileUrl} fileName={submission.fileName} />
      </View>

      <View style={styles.section}>
        <SectionHeader title="Nhận xét chi tiết" subtitle="Do AI tạo, giảng viên có thể điều chỉnh điểm" />
        {graded ? (
          <AIFeedbackView
          data={submission.aiFeedbackData}
          text={submission.aiFeedback}
          files={submission.files}
          fileUrl={submission.fileUrl}
          fileName={submission.fileName}
        />
        ) : (
          <Callout tone="info">Bài của bạn chưa được chấm. Kết quả và nhận xét sẽ hiển thị tại đây.</Callout>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scoreWrap: { alignItems: 'center', gap: 4, marginVertical: spacing.lg },
  score: { marginVertical: 2 },
  info: { marginTop: spacing.md },
  appeal: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  section: { gap: spacing.sm },
  desc: { marginTop: spacing.sm, lineHeight: 22 },
  assignmentFile: { marginTop: spacing.md },
});
