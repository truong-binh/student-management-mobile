import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bot, Clock, MessageSquare, PencilLine, RefreshCw, Send } from 'lucide-react-native';
import { submissionsApi } from '../../api/assignments';
import { AIFeedbackView } from '../../components/AIFeedbackView';
import { SubmissionFiles } from '../../components/FileViews';
import { AppText } from '../../components/ui/AppText';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { Callout, InfoRow } from '../../components/ui/Blocks';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Screen, SectionHeader } from '../../components/ui/Layout';
import { Sheet } from '../../components/ui/Sheet';
import { ErrorState, LoadingView } from '../../components/ui/States';
import { TextField } from '../../components/ui/TextField';
import { APPEAL_LECTURER_LABELS, APPEAL_MAX_LENGTH } from '../../constants';
import { qk } from '../../hooks/queries';
import type { AppScreenProps } from '../../navigation/types';
import { colors, radius, spacing } from '../../theme';
import { formatDateTime } from '../../utils/date';
import { assignmentOf, idOf, studentOf } from '../../utils/entity';
import { formatScore, isGraded, scoreLabel } from '../../utils/grade';
import { toast } from '../../utils/toast';

export function SubmissionReviewScreen({ route, navigation }: AppScreenProps<'SubmissionReview'>) {
  const { submissionId } = route.params;
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: qk.submission(submissionId), queryFn: () => submissionsApi.detail(submissionId) });
  const [scoreSheet, setScoreSheet] = useState(false);
  const [scoreText, setScoreText] = useState('');
  const [scoreError, setScoreError] = useState<string | undefined>();
  const [reply, setReply] = useState('');

  const submission = query.data;
  const assignment = submission ? assignmentOf(submission) : null;
  const student = submission ? studentOf(submission) : null;
  const maxScore = assignment?.maxScore ?? 10;
  const assignmentId = submission ? idOf(submission.assignment as string) : '';

  useEffect(() => {
    if (student?.fullName) {
      navigation.setOptions({ title: student.fullName });
    }
  }, [student?.fullName, navigation]);

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: qk.submission(submissionId) }),
      assignmentId ? queryClient.invalidateQueries({ queryKey: ['assignment', assignmentId] }) : Promise.resolve(),
    ]);
  };

  const gradeAI = useMutation({
    mutationFn: () => submissionsApi.gradeAI(submissionId),
    onSuccess: async () => {
      await refresh();
      toast.success('AI đã chấm xong');
    },
    onError: e => toast.error(e, 'AI chấm thất bại'),
  });

  const adjust = useMutation({
    mutationFn: (score: number) => submissionsApi.adjustScore(submissionId, score),
    onSuccess: async res => {
      await refresh();
      setScoreSheet(false);
      const changed = res.data?.adjusted;
      toast.success(
        'Đã cập nhật điểm',
        changed ? `${formatScore(changed.oldScore)} → ${formatScore(changed.newScore)}. Sinh viên sẽ được thông báo.` : undefined,
      );
    },
    onError: e => toast.error(e, 'Cập nhật điểm thất bại'),
  });

  const sendReply = useMutation({
    mutationFn: () => submissionsApi.reply(submissionId, reply.trim()),
    onSuccess: async () => {
      setReply('');
      await refresh();
      toast.success('Đã trả lời phúc khảo', 'Sinh viên sẽ nhận được thông báo.');
    },
    onError: e => toast.error(e, 'Gửi trả lời thất bại'),
  });

  if (query.isLoading) {
    return <LoadingView />;
  }
  if (query.error || !submission) {
    return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  }

  const graded = isGraded(submission);
  const label = scoreLabel(submission.score);
  const appeal = submission.feedbackStatus ?? 'NONE';

  const submitScore = () => {
    const value = Number(scoreText.replace(',', '.'));
    if (!scoreText.trim() || Number.isNaN(value)) {
      setScoreError('Vui lòng nhập điểm hợp lệ');
      return;
    }
    if (value < 0 || value > maxScore) {
      setScoreError(`Điểm phải từ 0 đến ${maxScore}`);
      return;
    }
    setScoreError(undefined);
    Alert.alert(
      'Xác nhận cập nhật điểm',
      `${formatScore(submission.score)} → ${formatScore(value)} (${scoreLabel(value).label}). Sinh viên sẽ nhận được thông báo.`,
      [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Cập nhật', onPress: () => adjust.mutate(value) },
      ],
    );
  };

  // Chấm lại bằng AI khi đã có điểm (bản Web cho phép bấm "AI Chấm" ở mọi bài đã nộp)
  const confirmRegrade = () =>
    Alert.alert('Chấm lại bằng AI?', 'AI sẽ chấm lại bài này và ghi đè điểm, nhận xét hiện tại.', [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Chấm lại', onPress: () => gradeAI.mutate() },
    ]);

  const typedScore = Number(scoreText.replace(',', '.'));
  const typedValid = scoreText.trim() !== '' && !Number.isNaN(typedScore) && typedScore >= 0 && typedScore <= maxScore;

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => query.refetch()} keyboard>
      <Card>
        <View style={styles.studentRow}>
          <Avatar name={student?.fullName} size={44} />
          <View style={styles.flex}>
            <AppText variant="h3">{student?.fullName ?? '—'}</AppText>
            <AppText variant="caption" secondary>
              {student?.userCode} · {student?.email}
            </AppText>
          </View>
        </View>
        <AppText variant="captionStrong" color={colors.primary} style={styles.mt}>
          {assignment?.title ?? 'Bài tập'}
        </AppText>
        <InfoRow label="Nộp lúc" value={formatDateTime(submission.submittedAt ?? submission.createdAt)} icon={Clock} />
        {submission.gradedAt ? <InfoRow label="Chấm lúc" value={formatDateTime(submission.gradedAt)} icon={Bot} /> : null}
        <View style={styles.scoreRow}>
          <View>
            <AppText variant="caption" secondary>
              Điểm
            </AppText>
            <AppText variant="display" color={graded ? colors.primary : colors.textMuted}>
              {graded ? formatScore(submission.score) : '—'}
              <AppText variant="h3" muted>
                /{maxScore}
              </AppText>
            </AppText>
          </View>
          <View style={styles.badges}>
            {graded ? <Badge label={label.label} tone={label.tone} /> : <Badge label="Chưa chấm" tone="warning" />}
            {appeal !== 'NONE' ? (
              <Badge label={APPEAL_LECTURER_LABELS[appeal].label} tone={APPEAL_LECTURER_LABELS[appeal].tone} />
            ) : null}
          </View>
        </View>
        {graded ? (
          <View style={styles.actions}>
            <Button
              title="Điều chỉnh điểm"
              icon={PencilLine}
              variant="outline"
              style={styles.flex}
              onPress={() => {
                setScoreText(String(submission.score ?? ''));
                setScoreError(undefined);
                setScoreSheet(true);
              }}
            />
            <Button
              title={gradeAI.isPending ? 'AI đang chấm…' : 'Chấm lại AI'}
              icon={RefreshCw}
              variant="secondary"
              style={styles.flex}
              loading={gradeAI.isPending}
              onPress={confirmRegrade}
            />
          </View>
        ) : (
          <>
            <Callout tone="info" icon={Bot}>
              Hệ thống chấm bằng AI dựa trên mô tả bài tập; sau khi AI chấm bạn có thể điều chỉnh điểm.
            </Callout>
            <Button
              title={gradeAI.isPending ? 'AI đang chấm… (≤ 1 phút)' : 'Chấm bằng AI'}
              icon={Bot}
              onPress={() => gradeAI.mutate()}
              loading={gradeAI.isPending}
              style={styles.mt}
            />
          </>
        )}
      </Card>

      <View style={styles.section}>
        <SectionHeader title="Tệp bài nộp" subtitle="Chạm để mở/tải về" />
        <SubmissionFiles files={submission.files} fileUrl={submission.fileUrl} fileName={submission.fileName} />
      </View>

      {appeal !== 'NONE' ? (
        <Card>
          <View style={styles.head}>
            <MessageSquare size={18} color={colors.warning} />
            <AppText variant="h3">Phúc khảo của sinh viên</AppText>
          </View>
          <View style={[styles.bubble, styles.studentBubble]}>
            <AppText selectable>{submission.studentFeedback?.content}</AppText>
            <AppText variant="small" muted style={styles.time}>
              Gửi lúc {formatDateTime(submission.studentFeedback?.submittedAt)}
            </AppText>
          </View>
          {submission.lecturerReply?.content ? (
            <View style={[styles.bubble, styles.replyBubble]}>
              <AppText variant="captionStrong" color={colors.success}>
                Bạn đã trả lời
              </AppText>
              <AppText selectable>{submission.lecturerReply.content}</AppText>
              <AppText variant="small" muted style={styles.time}>
                {formatDateTime(submission.lecturerReply.repliedAt)}
              </AppText>
            </View>
          ) : null}
          <TextField
            label={submission.lecturerReply?.content ? 'Trả lời lại' : 'Trả lời sinh viên'}
            value={reply}
            onChangeText={setReply}
            multiline
            maxLength={APPEAL_MAX_LENGTH}
            showCounter
            placeholder="Giải thích điểm hoặc thông báo đã điều chỉnh…"
            style={styles.textarea}
          />
          <Button
            title="Gửi trả lời"
            icon={Send}
            onPress={() => sendReply.mutate()}
            loading={sendReply.isPending}
            disabled={!reply.trim()}
          />
        </Card>
      ) : null}

      <View style={styles.section}>
        <SectionHeader title="Nhận xét của AI" />
        <AIFeedbackView
          data={submission.aiFeedbackData}
          text={submission.aiFeedback}
          files={submission.files}
          fileUrl={submission.fileUrl}
          fileName={submission.fileName}
        />
      </View>

      <Sheet
        visible={scoreSheet}
        onClose={() => setScoreSheet(false)}
        title="Điều chỉnh điểm"
        subtitle={`Từ 0 đến ${maxScore}. Sinh viên sẽ nhận được thông báo.`}
        footer={<Button title="Lưu điểm" fullWidth loading={adjust.isPending} onPress={submitScore} />}>
        <TextField
          label="Điểm mới"
          value={scoreText}
          onChangeText={t => {
            setScoreText(t);
            setScoreError(undefined);
          }}
          keyboardType="decimal-pad"
          error={scoreError}
          autoFocus
          onSubmitEditing={submitScore}
        />
        <View style={styles.liveLabel}>
          <AppText variant="caption" secondary>
            Xếp loại:
          </AppText>
          {typedValid ? (
            <Badge label={scoreLabel(typedScore).label} tone={scoreLabel(typedScore).tone} />
          ) : (
            <AppText variant="caption" muted>
              —
            </AppText>
          )}
          <AppText variant="caption" muted style={styles.flex}>
            Điểm cũ: {formatScore(submission.score)}
          </AppText>
        </View>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  actions: { flexDirection: 'row', gap: spacing.sm },
  liveLabel: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs },
  studentRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  mt: { marginTop: spacing.md },
  scoreRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: spacing.md },
  badges: { alignItems: 'flex-end', gap: spacing.xs },
  section: { gap: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  bubble: { padding: spacing.md, borderRadius: radius.md, marginBottom: spacing.md, gap: 4 },
  studentBubble: { backgroundColor: colors.warningSoft },
  replyBubble: { backgroundColor: colors.successSoft },
  time: { marginTop: 4 },
  textarea: { minHeight: 100, textAlignVertical: 'top' },
});
