import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { SquarePen } from 'lucide-react-native';
import { CourseHeader } from '../../components/course/CourseHeader';
import { Segmented } from '../../components/ui/Controls';
import { IconButton, Screen } from '../../components/ui/Layout';
import { ErrorState, LoadingView } from '../../components/ui/States';
import { useCourse } from '../../hooks/queries';
import type { AppScreenProps, LecturerCourseTab } from '../../navigation/types';
import { spacing } from '../../theme';
import { LecturerAssignmentsTab } from './course/AssignmentsTab';
import { LecturerAttendanceTab } from './course/AttendanceTab';
import { LecturerGradesTab } from './course/GradesTab';
import { LecturerOverviewTab } from './course/OverviewTab';
import { LecturerStudentsTab } from './course/StudentsTab';

const TABS: { value: LecturerCourseTab; label: string }[] = [
  { value: 'overview', label: 'Tổng quan' },
  { value: 'students', label: 'Sinh viên' },
  { value: 'attendance', label: 'Điểm danh' },
  { value: 'assignments', label: 'Bài tập' },
  { value: 'grades', label: 'Điểm' },
];

export function LecturerCourseScreen({ route, navigation }: AppScreenProps<'LecturerCourse'>) {
  const { courseId } = route.params;
  const [tab, setTab] = useState<LecturerCourseTab>(route.params.tab ?? 'overview');
  const course = useCourse(courseId);
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (route.params.tab) {
      setTab(route.params.tab);
    }
  }, [route.params.tab]);

  useEffect(() => {
    if (course.data) {
      navigation.setOptions({
        title: course.data.courseCode,
        headerRight: () => (
          <IconButton icon={SquarePen} label="Sửa thông tin lớp" onPress={() => navigation.navigate('CourseForm', { courseId })} />
        ),
      });
    }
  }, [course.data, courseId, navigation]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await queryClient.invalidateQueries({ queryKey: ['course', courseId] });
      await queryClient.invalidateQueries({ queryKey: ['assignment'] });
    } finally {
      setRefreshing(false);
    }
  };

  if (course.isLoading) {
    return <LoadingView />;
  }
  if (course.error || !course.data) {
    return <ErrorState error={course.error} onRetry={() => course.refetch()} />;
  }

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh} keyboard>
      <CourseHeader course={course.data} />
      {/* 5 tab: cuộn ngang trên màn hình hẹp */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
        <Segmented<LecturerCourseTab> value={tab} onChange={setTab} options={TABS} />
      </ScrollView>
      {tab === 'overview' ? <LecturerOverviewTab courseId={courseId} /> : null}
      {tab === 'students' ? <LecturerStudentsTab courseId={courseId} courseCode={course.data.courseCode} /> : null}
      {tab === 'attendance' ? <LecturerAttendanceTab courseId={courseId} /> : null}
      {tab === 'assignments' ? <LecturerAssignmentsTab courseId={courseId} /> : null}
      {tab === 'grades' ? <LecturerGradesTab courseId={courseId} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabs: { minWidth: '100%', paddingVertical: spacing.xs },
});
