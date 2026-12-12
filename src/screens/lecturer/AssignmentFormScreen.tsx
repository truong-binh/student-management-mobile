import React, { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { StyleSheet } from 'react-native';
import { Save } from 'lucide-react-native';
import { assignmentsApi } from '../../api/assignments';
import { DateTimeField } from '../../components/DateTimeField';
import { FilePickerField, FileTile } from '../../components/FileViews';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Screen } from '../../components/ui/Layout';
import { ErrorState, LoadingView } from '../../components/ui/States';
import { FormTextField } from '../../components/ui/TextField';
import { qk, useAssignment, useCourse } from '../../hooks/queries';
import type { AppScreenProps } from '../../navigation/types';
import { spacing } from '../../theme';
import type { PickedFile } from '../../types/models';
import { dayjs } from '../../utils/date';
import { FILE_RULES } from '../../utils/file';
import { toast } from '../../utils/toast';
import { AssignmentFormValues, assignmentSchema } from '../../validators';

// Khi sửa: hạn nộp chỉ bị kiểm tra "trong tương lai" nếu thực sự thay đổi (giống backend).
const editSchema = assignmentSchema.extend({ dueDate: z.date({ error: 'Vui lòng chọn hạn nộp' }) });

export function AssignmentFormScreen({ route, navigation }: AppScreenProps<'AssignmentForm'>) {
  const { courseId, assignmentId } = route.params;
  const editing = !!assignmentId;
  const queryClient = useQueryClient();
  const course = useCourse(courseId);
  const assignment = useAssignment(assignmentId ?? '');
  const [file, setFile] = useState<PickedFile[]>([]);
  const defaultDue = useMemo(() => dayjs().add(7, 'day').hour(23).minute(59).second(0).millisecond(0).toDate(), []);

  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { isSubmitting },
  } = useForm<AssignmentFormValues>({
    resolver: zodResolver(editing ? editSchema : assignmentSchema),
    defaultValues: { title: '', description: '', maxScore: 10, dueDate: defaultDue },
  });

  useEffect(() => {
    navigation.setOptions({ title: editing ? 'Sửa bài tập' : 'Giao bài tập' });
  }, [editing, navigation]);

  useEffect(() => {
    if (assignment.data) {
      reset({
        title: assignment.data.title,
        description: assignment.data.description ?? '',
        maxScore: assignment.data.maxScore,
        dueDate: new Date(assignment.data.dueDate),
      });
    }
  }, [assignment.data, reset]);

  const save = useMutation({
    mutationFn: async (values: AssignmentFormValues) => {
      const due = values.dueDate as Date;
      const dueChanged = !editing || !assignment.data || !dayjs(due).isSame(dayjs(assignment.data.dueDate), 'minute');
      const payload = {
        title: values.title.trim(),
        description: values.description?.trim() ?? '',
        maxScore: Number(values.maxScore),
        dueDate: dueChanged ? due.toISOString() : undefined,
        file: file[0] ?? null,
      };
      return editing ? assignmentsApi.update(assignmentId!, payload) : assignmentsApi.create(courseId, payload);
    },
    onSuccess: async res => {
      await queryClient.invalidateQueries({ queryKey: qk.courseAssignments(courseId) });
      if (editing) {
        await queryClient.invalidateQueries({ queryKey: qk.assignment(assignmentId!) });
        toast.success('Đã cập nhật bài tập');
        navigation.goBack();
      } else {
        toast.success('Đã giao bài tập', 'Sinh viên trong lớp sẽ nhận được thông báo.');
        navigation.replace('AssignmentManage', { courseId, assignmentId: res.data._id });
      }
    },
    onError: e => toast.error(e, editing ? 'Cập nhật bài tập thất bại' : 'Giao bài tập thất bại'),
  });

  const onSubmit = handleSubmit(values => {
    const due = values.dueDate as Date;
    if (editing && assignment.data) {
      const changed = !dayjs(due).isSame(dayjs(assignment.data.dueDate), 'minute');
      if (changed && due.getTime() <= Date.now()) {
        setError('dueDate', { message: 'Hạn nộp phải là thời điểm trong tương lai' });
        return;
      }
    }
    return save.mutateAsync(values).catch(() => undefined);
  });

  if (editing && assignment.isLoading) {
    return <LoadingView />;
  }
  if (editing && assignment.error) {
    return <ErrorState error={assignment.error} onRetry={() => assignment.refetch()} />;
  }

  return (
    <Screen
      keyboard
      footer={
        <Button
          title={editing ? 'Lưu thay đổi' : 'Giao bài tập'}
          icon={Save}
          size="lg"
          onPress={onSubmit}
          loading={isSubmitting || save.isPending}
        />
      }>
      {course.data ? (
        <AppText variant="caption" secondary>
          {course.data.courseCode} · {course.data.courseName}
        </AppText>
      ) : null}
      <Card>
        <FormTextField control={control} name="title" label="Tiêu đề" required placeholder="VD: Bài tập tuần 3 – REST API" maxLength={200} />
        <FormTextField
          control={control}
          name="description"
          label="Mô tả yêu cầu"
          placeholder="Nội dung, tiêu chí chấm… (AI dùng mô tả này khi chấm bài)"
          multiline
          maxLength={5000}
          showCounter
          style={styles.textarea}
        />
        <Controller
          control={control}
          name="dueDate"
          render={({ field, fieldState }) => (
            <DateTimeField
              label="Hạn nộp"
              required
              value={(field.value as Date) ?? null}
              onChange={field.onChange}
              minimumDate={new Date()}
              error={fieldState.error?.message}
            />
          )}
        />
        <FormTextField
          control={control}
          name="maxScore"
          label="Điểm tối đa"
          required
          numeric
          keyboardType="decimal-pad"
          hint="Lớn hơn 0 và không quá 100 (mặc định 10)"
        />
      </Card>
      <Card style={styles.fileCard}>
        <AppText variant="h3">Tệp đề bài (tùy chọn)</AppText>
        {editing && assignment.data?.fileUrl && !file.length ? (
          <FileTile name="" url={assignment.data.fileUrl} meta="Tệp hiện tại · chọn tệp mới để thay thế" />
        ) : null}
        <FilePickerField files={file} onChange={setFile} rule={FILE_RULES.assignment} label={editing ? 'Chọn tệp thay thế' : 'Chọn tệp'} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  textarea: { minHeight: 120, textAlignVertical: 'top' },
  fileCard: { gap: spacing.sm },
});
