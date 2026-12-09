import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Bot, CircleCheck, Clock, FileText, Send, TriangleAlert, Trophy } from 'lucide-react-native';
import { submissionsApi } from '../../api/assignments';
import { AppText } from '../../components/ui/AppText';
import { Badge } from '../../components/ui/Badge';
import { Callout, InfoRow } from '../../components/ui/Blocks';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Screen, SectionHeader } from '../../components/ui/Layout';
import { ErrorState, LoadingView } from '../../components/ui/States';
import { FilePickerField, FileTile, SubmissionFiles } from '../../components/FileViews';
import { qk, useAssignment, useCourse, useMySubmissions, useSubmissionByAssignment } from '../../hooks/queries';
import type { AppScreenProps } from '../../navigation/types';
import { colors, radius, spacing } from '../../theme';
import type { PickedFile } from '../../types/models';
import { Countdown, formatDateTime, getCountdown } from '../../utils/date';
import { FILE_RULES, UPLOAD_ALLOWED_EXTENSIONS } from '../../utils/file';
import { formatScore, isGraded } from '../../utils/grade';
import { errorMessage, toast } from '../../utils/toast';

type Stage = 'idle' | 'uploading' | 'grading';

function useCountdown(dueDate: string | undefined) {
  const [value, setValue] = useState<Countdown>(() => getCountdown(dueDate));
  useEffect(() => {
    setValue(getCountdown(dueDate));
    const timer = setInterval(() => setValue(getCountdown(dueDate)), 1000);
    return () => clearInterval(timer);
  }, [dueDate]);
  return value;
}

function CountdownBox({ countdown }: { countdown: Countdown }) {
  if (countdown.expired) {
    return (
      <View style={[styles.countdown, styles.countdownExpired]}>
        <TriangleAlert size={18} color={colors.danger} />
        <AppText variant="bodyStrong" color={colors.danger}>
          Đã hết hạn nộp bài
        </AppText>
      </View>
    );
  }
  const urgent = countdown.days === 0;
  const parts = [
    { value: countdown.days, label: 'ngày' },
    { value: countdown.hours, label: 'giờ' },
    { value: countdown.minutes, label: 'phút' },
    { value: countdown.seconds, label: 'giây' },
  ];
  return (
    <View style={[styles.countdown, urgent && styles.countdownUrgent]} accessibilityLabel={`Còn ${countdown.days} ngày ${countdown.hours} giờ ${countdown.minutes} phút`}>
      {parts.map(p => (
        <View key={p.label} style={styles.countPart}>
          <AppText variant="h2" color={urgent ? colors.danger : colors.primary}>
            {String(p.value).padStart(2, '0')}
          </AppText>
          <AppText variant="small" muted>
            {p.label}
          </AppText>
        </View>
      ))}
    </View>
  );
}

export function AssignmentSubmitScreen({ route, navigation }: AppScreenProps<'AssignmentSubmit'>) {
  const { courseId, assignmentId } = route.params;
  const queryClient = useQueryClient();
  const assignment = useAssignment(assignmentId);
  const course = useCourse(courseId);
  const mySubmissions = useMySubmissions();
  const submission = useSubmissionByAssignment(mySubmissions.data)[assignmentId] ?? null;
  const countdown = useCountdown(assignment.data?.dueDate);
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [stage, setStage] = useState<Stage>('idle');

  const invalidate = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: qk.mySubmissions }),
      queryClient.invalidateQueries({ queryKey: qk.courseAssignments(courseId) }),
    ]);

  // Giống Web: nộp bài rồi gọi AI chấm ngay; AI lỗi thì bài vẫn được nộp và chờ chấm lại.
  const submit = useMutation({
    mutationFn: async () => {
      setStage('uploading');
      const created = (await submissionsApi.submit(assignmentId, files)).data;
      setStage('grading');
      try {
        await submissionsApi.gradeAI(created._id);
        return { graded: true as const };
      } catch (error) {
        return { graded: false as const, aiError: errorMessage(error) };
      }
    },
    onSuccess: async result => {
      setFiles([]);
      await invalidate();
      if (result.graded) {
        toast.success('Nộp bài thành công', 'AI đã chấm xong bài của bạn.');
        navigation.replace('AssignmentResult', { courseId, assignmentId });
      } else {
        toast.info('Đã nộp bài', `AI chưa chấm được: ${result.aiError}. Bạn có thể thử chấm lại sau.`);
      }
    },
    onError: error => toast.error(error, 'Nộp bài thất bại'),
    onSettled: () => setStage('idle'),
  });

  const regrade = useMutation({
    mutationFn: () => submissionsApi.gradeAI(submission!._id),
    onSuccess: async () => {
      await invalidate();
      toast.success('AI đã chấm xong');
      navigation.replace('AssignmentResult', { courseId, assignmentId });
    },
    onError: error => toast.error(error, 'AI chưa chấm được'),
  });

  const busy = submit.isPending || regrade.isPending;
  useEffect(() => {
    navigation.setOptions({ gestureEnabled: !busy, headerBackVisible: !busy });
  }, [busy, navigation]);

  const allowedText = useMemo(() => UPLOAD_ALLOWED_EXTENSIONS.map(e => `.${e}`).join(', '), []);

  if (assignment.isLoading || mySubmissions.isLoading) {
    return <LoadingView />;
  }
  if (assignment.error || !assignment.data) {
    return <ErrorState error={assignment.error} onRetry={() => assignment.refetch()} />;
  }
  const a = assignment.data;
  const graded = isGraded(submission);

  return (
    <Screen
      keyboard
      refreshing={mySubmissions.isRefetching}
      onRefresh={() => {
        assignment.refetch();
        mySubmissions.refetch();
      }}
      footer={
        !submission && !countdown.expired ? (
          <Button
            title={stage === 'grading' ? 'AI đang chấm bài…' : stage === 'uploading' ? 'Đang tải lên…' : 'Nộp bài'}
            icon={Send}
            onPress={() => {
              if (!files.length) {
                toast.error('Vui lòng chọn ít nhất một file để nộp!');
                return;
              }
              submit.mutate();
            }}
            loading={submit.isPending}
            disabled={!files.length}
            size="lg"
            accessibilityHint="Tải bài lên và gửi AI chấm điểm"
          />
        ) : undefined
      }>
      <Card>
        <AppText variant="captionStrong" color={colors.primary}>
          {course.data ? `${course.data.courseCode} · ${course.data.courseName}` : a.courseName ?? ''}
        </AppText>
        <AppText variant="h2" style={styles.title}>
          {a.title}
        </AppText>
        <InfoRow label="Hạn nộp" value={formatDateTime(a.dueDate)} icon={Clock} />
        <InfoRow label="Điểm tối đa" value={String(a.maxScore)} icon={Trophy} />
        <CountdownBox countdown={countdown} />
      </Card>

      {a.description ? (
        <Card>
          <AppText variant="h3">Mô tả yêu cầu</AppText>
          <AppText selectable style={styles.desc}>
            {a.description}
          </AppText>
        </Card>
      ) : null}

      {a.fileUrl ? (
        <View style={styles.section}>
          <SectionHeader title="Tệp đề bài" />
          <FileTile name="" url={a.fileUrl} meta="Chạm để mở hoặc tải về" />
        </View>
      ) : null}

      {submission ? (
        <Card>
          <View style={styles.rowBetween}>
            <AppText variant="h3">Bài đã nộp</AppText>
            <Badge
              label={graded ? 'Đã chấm' : submission.status === 'LATE' ? 'Nộp muộn' : 'Đã nộp · chờ chấm'}
              tone={graded ? 'success' : 'info'}
              icon={graded ? CircleCheck : undefined}
            />
          </View>
          <AppText variant="caption" secondary style={styles.mb}>
            Nộp lúc {formatDateTime(submission.submittedAt ?? submission.createdAt)} · Mỗi bài tập chỉ được nộp một lần.
          </AppText>
          <SubmissionFiles files={submission.files} fileUrl={submission.fileUrl} fileName={submission.fileName} />
          {graded ? (
            <View style={styles.scoreBox}>
              <AppText variant="caption" secondary>
                Điểm
              </AppText>
              <AppText variant="display" color={colors.primary}>
                {formatScore(submission.score)}
                <AppText variant="h3" muted>
                  /{a.maxScore}
                </AppText>
              </AppText>
            </View>
          ) : null}
          {graded ? (
            <Button
              title="Xem kết quả & nhận xét"
              icon={FileText}
              onPress={() => navigation.navigate('AssignmentResult', { courseId, assignmentId })}
              style={styles.mt}
            />
          ) : (
            <>
              <Callout tone="info" icon={Bot}>
                Bài đang chờ chấm. Nếu AI chưa chấm được lúc nộp, bạn có thể yêu cầu AI chấm lại (mất khoảng 10–60 giây).
              </Callout>
              <Button
                title={regrade.isPending ? 'AI đang chấm…' : 'Yêu cầu AI chấm bài'}
                icon={Bot}
                variant="outline"
                onPress={() => regrade.mutate()}
                loading={regrade.isPending}
                style={styles.mt}
              />
            </>
          )}
        </Card>
      ) : countdown.expired ? (
        <Callout tone="danger" icon={TriangleAlert} title="Không thể nộp bài">
          Bài tập đã quá hạn nộp. Liên hệ giảng viên nếu bạn có lý do chính đáng.
        </Callout>
      ) : (
        <Card>
          <AppText variant="h3" style={styles.mb}>
            Nộp bài
          </AppText>
          <FilePickerField
            files={files}
            onChange={setFiles}
            rule={FILE_RULES.submission}
            multiple
            label="Chọn tệp bài làm"
            disabled={busy}
            helper={`Tối đa 10 tệp, mỗi tệp ≤ 5MB. Định dạng: ${allowedText}`}
          />
          {stage !== 'idle' ? (
            <Callout tone="info" icon={Bot} title={stage === 'uploading' ? 'Đang tải bài lên…' : 'AI đang chấm bài…'}>
              Vui lòng giữ ứng dụng mở. Quá trình chấm có thể mất đến một phút.
            </Callout>
          ) : (
            <AppText variant="small" muted>
              Lưu ý: mỗi bài tập chỉ được nộp một lần, hãy kiểm tra kỹ tệp trước khi nộp.
            </AppText>
          )}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 2, marginBottom: spacing.sm },
  desc: { marginTop: spacing.sm, color: colors.text },
  section: { gap: spacing.sm },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md },
  mb: { marginBottom: spacing.md, marginTop: 4 },
  mt: { marginTop: spacing.md },
  scoreBox: { alignItems: 'center', marginTop: spacing.lg },
  countdown: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
  },
  countdownUrgent: { backgroundColor: colors.dangerSoft },
  countdownExpired: { backgroundColor: colors.dangerSoft, justifyContent: 'center' },
  countPart: { alignItems: 'center', minWidth: 54 },
});
