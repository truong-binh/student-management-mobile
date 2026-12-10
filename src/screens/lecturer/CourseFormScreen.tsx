import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Hash, Save, TriangleAlert } from 'lucide-react-native';
import { coursesApi } from '../../api/courses';
import {
  EditableComponent,
  GradeComponentsEditor,
  toEditable,
  toPayload,
  validateComponents,
} from '../../components/GradeComponentsEditor';
import { AppText } from '../../components/ui/AppText';
import { Callout } from '../../components/ui/Blocks';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ChipGroup } from '../../components/ui/Controls';
import { Screen } from '../../components/ui/Layout';
import { ErrorState, LoadingView } from '../../components/ui/States';
import { FormTextField } from '../../components/ui/TextField';
import { DEFAULT_GRADE_COMPONENTS, semesterOptions } from '../../constants';
import { qk, useCourse } from '../../hooks/queries';
import type { AppScreenProps } from '../../navigation/types';
import { colors, spacing } from '../../theme';
import { toast } from '../../utils/toast';
import { CourseFormValues, courseSchema } from '../../validators';

export function CourseFormScreen({ route, navigation }: AppScreenProps<'CourseForm'>) {
  const courseId = route.params?.courseId;
  const editing = !!courseId;
  const queryClient = useQueryClient();
  const course = useCourse(courseId ?? '');
  const [components, setComponents] = useState<EditableComponent[]>(() => toEditable(DEFAULT_GRADE_COMPONENTS));
  const [componentError, setComponentError] = useState<string | null>(null);
  const semesters = useMemo(() => semesterOptions().reverse(), []);

  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting, isDirty },
  } = useForm<CourseFormValues>({
    resolver: zodResolver(courseSchema),
    defaultValues: { courseCode: '', courseName: '', semester: '', credits: 3, description: '' },
  });

  useEffect(() => {
    navigation.setOptions({ title: editing ? 'Sửa lớp học phần' : 'Tạo lớp học phần' });
  }, [editing, navigation]);

  useEffect(() => {
    if (course.data) {
      reset({
        courseCode: course.data.courseCode,
        courseName: course.data.courseName,
        semester: course.data.semester ?? '',
        credits: course.data.credits,
        description: course.data.description ?? '',
      });
    }
  }, [course.data, reset]);

  const save = useMutation({
    mutationFn: async (values: CourseFormValues) => {
      const info = {
        courseCode: values.courseCode.trim().toUpperCase(),
        courseName: values.courseName.trim(),
        semester: values.semester,
        credits: Number(values.credits),
        description: values.description?.trim() || undefined,
      };
      return editing ? coursesApi.update(courseId!, info) : coursesApi.create(info, toPayload(components));
    },
    onSuccess: async saved => {
      await queryClient.invalidateQueries({ queryKey: qk.courses });
      if (editing) {
        await queryClient.invalidateQueries({ queryKey: qk.course(courseId!) });
        toast.success('Cập nhật lớp học phần thành công');
        navigation.goBack();
      } else {
        toast.success('Tạo lớp học phần thành công', 'Hãy thêm sinh viên vào lớp.');
        navigation.replace('LecturerCourse', { courseId: saved._id, tab: 'students' });
      }
    },
    onError: error => toast.error(error, editing ? 'Cập nhật thất bại' : 'Tạo lớp thất bại'),
  });

  const onSubmit = handleSubmit(values => {
    if (!editing) {
      const err = validateComponents(components);
      setComponentError(err);
      if (err) {
        return;
      }
    }
    return save.mutateAsync(values).catch(() => undefined);
  });

  if (editing && course.isLoading) {
    return <LoadingView />;
  }
  if (editing && course.error) {
    return <ErrorState error={course.error} onRetry={() => course.refetch()} />;
  }

  return (
    <Screen
      keyboard
      footer={
        <Button
          title={editing ? 'Lưu thay đổi' : 'Tạo lớp học phần'}
          icon={Save}
          onPress={onSubmit}
          loading={isSubmitting || save.isPending}
          disabled={editing && !isDirty}
          size="lg"
        />
      }>
      <Card>
        <AppText variant="h3" style={styles.mb}>
          Thông tin lớp
        </AppText>
        <FormTextField
          control={control}
          name="courseCode"
          label="Mã lớp học phần"
          required
          icon={Hash}
          placeholder="VD: INT1340N01"
          autoCapitalize="characters"
          autoCorrect={false}
          hint="Chỉ gồm chữ cái và số, không trùng với lớp khác"
        />
        <FormTextField control={control} name="courseName" label="Tên học phần" required placeholder="VD: Lập trình Web" maxLength={100} />
        <FormTextField control={control} name="credits" label="Số tín chỉ" required numeric keyboardType="number-pad" placeholder="1 – 10" />
        <Controller
          control={control}
          name="semester"
          render={({ field, fieldState }) => (
            <View style={styles.semester}>
              <AppText variant="captionStrong" style={styles.label}>
                Học kỳ <AppText color={colors.danger}>*</AppText>
              </AppText>
              <ChipGroup value={field.value} onChange={field.onChange} options={semesters.map(s => ({ value: s, label: s }))} />
              {fieldState.error ? (
                <AppText variant="small" color={colors.danger}>
                  {fieldState.error.message}
                </AppText>
              ) : null}
            </View>
          )}
        />
        <FormTextField
          control={control}
          name="description"
          label="Mô tả lớp học"
          placeholder="Giới thiệu ngắn về học phần, yêu cầu, lịch học…"
          multiline
          maxLength={2000}
          showCounter
        />
      </Card>

      {!editing ? (
        <Card>
          <AppText variant="h3">Cấu trúc điểm</AppText>
          <AppText variant="caption" secondary style={styles.mb}>
            Mặc định theo Web; có thể chỉnh trước khi tạo. Sau khi đã nhập điểm cho sinh viên sẽ không sửa được hệ số.
          </AppText>
          {componentError ? (
            <Callout tone="danger" icon={TriangleAlert}>
              {componentError}
            </Callout>
          ) : null}
          <GradeComponentsEditor
            items={components}
            onChange={next => {
              setComponents(next);
              setComponentError(null);
            }}
          />
        </Card>
      ) : (
        <Button
          title="Chỉnh cấu trúc điểm"
          variant="secondary"
          onPress={() => navigation.navigate('GradeConfig', { courseId: courseId! })}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  mb: { marginBottom: spacing.md },
  semester: { marginBottom: spacing.md, gap: spacing.xs + 2 },
  label: { color: colors.text },
});
