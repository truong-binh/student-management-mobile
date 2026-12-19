import React, { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Bot, MessageSquare, MessageSquareReply, Send, Undo2 } from 'lucide-react-native';
import { submissionsApi } from '../../api/assignments';
import { AppText } from '../../components/ui/AppText';
import { Badge } from '../../components/ui/Badge';
import { Callout } from '../../components/ui/Blocks';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Screen } from '../../components/ui/Layout';
import { EmptyState, ErrorState, LoadingView } from '../../components/ui/States';
import { TextField } from '../../components/ui/TextField';
import { APPEAL_MAX_LENGTH, APPEAL_STUDENT_LABELS } from '../../constants';
import { qk, useAssignment, useMySubmissions, useSubmissionByAssignment } from '../../hooks/queries';
import type { AppScreenProps } from '../../navigation/types';
import { colors, radius, spacing } from '../../theme';
import { formatDateTime } from '../../utils/date';
import { formatScore, isGraded } from '../../utils/grade';
import { reviewLine, reviewSeverity } from '../../utils/codeReview';
import { toast } from '../../utils/toast';

const SEVERITY_TAG = {
  error: { label: 'LỖI', tone: 'danger' },
  warning: { label: 'CẢNH BÁO', tone: 'warning' },
  suggestion: { label: 'GỢI Ý', tone: 'success' },
} as const;

export function GradeAppealScreen({ route, navigation }: AppScreenProps<'GradeAppeal'>) {
  const { courseId, assignmentId } = route.params;
  const queryClient = useQueryClient();
  const assignment = useAssignment(assignmentId);
  const mySubmissions = useMySubmissions();
  const submission = useSubmissionByAssignment(mySubmissions.data)[assignmentId] ?? null;
  const [content, setContent] = useState('');
  const [error, setError] = useState<string | undefined>();

  const send = useMutation({
    mutationFn: () => submissionsApi.sendFeedback(submission!._id, content.trim()),
    onSuccess: async () => {
      setContent('');
      await queryClient.invalidateQueries({ queryKey: qk.mySubmissions });
      toast.success('Đã gửi yêu cầu phúc khảo', 'Giảng viên sẽ nhận được thông báo.');
    },
    onError: e => toast.error(e, 'Gửi phúc khảo thất bại'),
  });

  const revoke = useMutation({
    mutationFn: () => submissionsApi.revokeFeedback(submission!._id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: qk.mySubmissions });
      toast.success('Đã thu hồi yêu cầu phúc khảo');
    },
    onError: e => toast.error(e, 'Thu hồi thất bại'),
  });

  if (assignment.isLoading || mySubmissions.isLoading) {
    return <LoadingView />;
  }
  if (mySubmissions.error) {
    return <ErrorState error={mySubmissions.error} onRetry={() => mySubmissions.refetch()} />;
  }
  if (!submission || !isGraded(submission)) {
    return (
      <Screen>
        <EmptyState
          icon={MessageSquare}
          title="Chưa thể phúc khảo"
          description="Chỉ có thể gửi phúc khảo khi bài nộp đã được chấm điểm."
          actionLabel="Về bài tập"
          onAction={() => navigation.replace('AssignmentSubmit', { courseId, assignmentId })}
        />
      </Screen>
    );
  }

  const status = submission.feedbackStatus ?? 'NONE';
  const sent = status !== 'NONE';
  // Tóm tắt nhận xét AI (tối đa 5 lỗi) như trang phúc khảo bản Web
  const ai = submission.aiFeedbackData;

  const submit = () => {
    const value = content.trim();
    if (!value) {
      setError('Vui lòng nhập nội dung phúc khảo');
      return;
    }
    if (value.length > APPEAL_MAX_LENGTH) {
      setError(`Tối đa ${APPEAL_MAX_LENGTH} ký tự`);
      return;
    }
    setError(undefined);
    send.mutate();
  };

  return (
    <Screen
      keyboard
      refreshing={mySubmissions.isRefetching}
      onRefresh={() => mySubmissions.refetch()}
      footer={
        !sent ? <Button title="Gửi phúc khảo" icon={Send} onPress={submit} loading={send.isPending} size="lg" /> : undefined
      }>
      <Card>
        <AppText variant="captionStrong" color={colors.primary}>
          Bài tập
        </AppText>
        <AppText variant="h3">{assignment.data?.title ?? 'Bài tập'}</AppText>
        <View style={styles.scoreRow}>
          <AppText variant="caption" secondary>
            Điểm hiện tại
          </AppText>
          <AppText variant="h2" color={colors.primary}>
            {formatScore(submission.score)}/{assignment.data?.maxScore ?? 10}
          </AppText>
        </View>
        {sent ? (
          <View style={styles.statusRow}>
            <AppText variant="caption" secondary>
              Trạng thái
            </AppText>
            <Badge label={APPEAL_STUDENT_LABELS[status].label} tone={APPEAL_STUDENT_LABELS[status].tone} />
          </View>
        ) : null}
        <View style={styles.links}>
          <Button
            title="Xem kết quả chấm chi tiết"
            variant="ghost"
            size="sm"
            onPress={() => navigation.navigate('AssignmentResult', { courseId, assignmentId })}
          />
          <Button
            title="Xem bảng điểm học phần"
            variant="ghost"
            size="sm"
            onPress={() => navigation.navigate('StudentCourse', { courseId, tab: 'grades' })}
          />
        </View>
      </Card>

      {ai && (ai.summary || ai.errors?.length) ? (
        <Card>
          <View style={styles.head}>
            <Bot size={18} color={colors.primary} />
            <AppText variant="h3">Nhận xét của AI</AppText>
          </View>
          {ai.summary ? (
            <AppText variant="caption" secondary style={styles.aiSummary}>
              {ai.summary}
            </AppText>
          ) : null}
          {(ai.errors ?? []).slice(0, 5).map((e, i) => {
            const tag = SEVERITY_TAG[reviewSeverity(e)];
            const line = reviewLine(e);
            return (
              <View key={i} style={styles.aiItem}>
                <View style={styles.aiItemHead}>
                  <Badge label={tag.label} tone={tag.tone} />
                  <AppText variant="small" muted numberOfLines={1} style={styles.flex}>
                    {e.location || (line ? `Dòng ${line}` : 'Toàn bài')}
                  </AppText>
                </View>
                <AppText variant="caption">{e.issue}</AppText>
              </View>
            );
          })}
          {(ai.errors?.length ?? 0) > 5 ? (
            <AppText variant="small" muted style={styles.aiMore}>
              Còn {(ai.errors?.length ?? 0) - 5} nhận xét khác trong trang kết quả chi tiết.
            </AppText>
          ) : null}
        </Card>
      ) : null}

      {sent ? (
        <>
          <Card>
            <View style={styles.head}>
              <MessageSquare size={18} color={colors.text} />
              <AppText variant="h3">Bạn đã gửi</AppText>
            </View>
            <View style={styles.bubble}>
              <AppText selectable>{submission.studentFeedback?.content}</AppText>
              <AppText variant="small" muted style={styles.time}>
                Gửi lúc {formatDateTime(submission.studentFeedback?.submittedAt)}
              </AppText>
            </View>
            {status !== 'RESOLVED' ? (
              <Button
                title="Thu hồi yêu cầu"
                icon={Undo2}
                variant="dangerOutline"
                loading={revoke.isPending}
                style={styles.mt}
                onPress={() =>
                  Alert.alert(
                    'Xác nhận thu hồi yêu cầu',
                    'Sau khi thu hồi, giảng viên sẽ không còn thấy yêu cầu này trong danh sách chờ xử lý.',
                    [
                      { text: 'Hủy', style: 'cancel' },
                      { text: 'Đồng ý', style: 'destructive', onPress: () => revoke.mutate() },
                    ],
                  )
                }
              />
            ) : null}
          </Card>
          <Card>
            <View style={styles.head}>
              <MessageSquareReply size={18} color={status === 'RESOLVED' ? colors.success : colors.warning} />
              <AppText variant="h3">{status === 'RESOLVED' ? 'Giảng viên trả lời' : 'Đang chờ giảng viên'}</AppText>
            </View>
            <View style={[styles.bubble, status === 'RESOLVED' ? styles.resolved : styles.pending]}>
              <AppText selectable style={status !== 'RESOLVED' ? styles.italic : undefined}>
                {submission.lecturerReply?.content ||
                  (status === 'RESOLVED'
                    ? 'Giảng viên đã xem và giải quyết yêu cầu của bạn.'
                    : 'Giảng viên chưa trả lời. Bạn sẽ nhận được thông báo khi có phản hồi.')}
              </AppText>
              {status === 'RESOLVED' && submission.lecturerReply?.repliedAt ? (
                <AppText variant="small" muted style={styles.time}>
                  Trả lời lúc {formatDateTime(submission.lecturerReply.repliedAt)}
                </AppText>
              ) : null}
            </View>
          </Card>
        </>
      ) : (
        <Card>
          <AppText variant="h3">Nội dung thắc mắc</AppText>
          <AppText variant="caption" secondary style={styles.hint}>
            Trình bày rõ vấn đề, ví dụ: "Code em chạy đúng trên máy cá nhân nhưng AI báo lỗi ở hàm …".
          </AppText>
          <TextField
            label="Chi tiết thắc mắc"
            required
            value={content}
            onChangeText={text => {
              setContent(text);
              if (error) {
                setError(undefined);
              }
            }}
            multiline
            maxLength={APPEAL_MAX_LENGTH}
            showCounter
            error={error}
            placeholder="Nhập nội dung phúc khảo…"
            style={styles.textarea}
          />
          <Callout tone="info">Bạn có thể thu hồi yêu cầu cho đến khi giảng viên trả lời.</Callout>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scoreRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.md },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  bubble: { padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.background },
  resolved: { backgroundColor: colors.successSoft },
  pending: { backgroundColor: colors.warningSoft },
  time: { marginTop: spacing.sm },
  mt: { marginTop: spacing.md },
  hint: { marginTop: 4, marginBottom: spacing.md },
  textarea: { minHeight: 160, textAlignVertical: 'top' },
  italic: { fontStyle: 'italic' },
  flex: { flex: 1 },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.sm },
  aiSummary: { marginTop: spacing.sm },
  aiItem: { marginTop: spacing.md, gap: 4 },
  aiItemHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  aiMore: { marginTop: spacing.md },
});
