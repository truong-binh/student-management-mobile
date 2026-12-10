import React, { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Info, Save, TriangleAlert } from 'lucide-react-native';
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
import { Screen } from '../../components/ui/Layout';
import { ErrorState, LoadingView } from '../../components/ui/States';
import { DEFAULT_GRADE_COMPONENTS } from '../../constants';
import { qk, useCourse } from '../../hooks/queries';
import type { AppScreenProps } from '../../navigation/types';
import { toast } from '../../utils/toast';

export function GradeConfigScreen({ route, navigation }: AppScreenProps<'GradeConfig'>) {
  const { courseId } = route.params;
  const queryClient = useQueryClient();
  const course = useCourse(courseId);
  const [items, setItems] = useState<EditableComponent[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (course.data) {
      setItems(toEditable(course.data.gradeComponents?.length ? course.data.gradeComponents : DEFAULT_GRADE_COMPONENTS));
    }
  }, [course.data]);

  const save = useMutation({
    mutationFn: () => coursesApi.updateGradeConfig(courseId, toPayload(items)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['course', courseId] });
      toast.success('Đã cập nhật cấu trúc điểm');
      navigation.goBack();
    },
    onError: e => toast.error(e, 'Cập nhật cấu trúc điểm thất bại'),
  });

  if (course.isLoading) {
    return <LoadingView />;
  }
  if (course.error || !course.data) {
    return <ErrorState error={course.error} onRetry={() => course.refetch()} />;
  }

  return (
    <Screen
      keyboard
      footer={
        <Button
          title="Lưu cấu trúc điểm"
          icon={Save}
          size="lg"
          loading={save.isPending}
          onPress={() => {
            const err = validateComponents(items);
            setError(err);
            if (!err) {
              save.mutate();
            }
          }}
        />
      }>
      <AppText variant="caption" secondary>
        {course.data.courseCode} · {course.data.courseName}
      </AppText>
      <Callout tone="info" icon={Info}>
        Tổng hệ số phải bằng 100% và bắt buộc có Điểm danh, Cuối kỳ. Không thể sửa khi lớp đã có sinh viên được nhập điểm.
      </Callout>
      {error ? (
        <Callout tone="danger" icon={TriangleAlert}>
          {error}
        </Callout>
      ) : null}
      <Card>
        <GradeComponentsEditor
          items={items}
          onChange={next => {
            setItems(next);
            setError(null);
          }}
          disabled={save.isPending}
        />
      </Card>
    </Screen>
  );
}
