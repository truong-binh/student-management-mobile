import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { CourseHeader } from '../../components/course/CourseHeader';
import { Segmented } from '../../components/ui/Controls';
import { Screen } from '../../components/ui/Layout';
import { ErrorState, LoadingView } from '../../components/ui/States';
import { qk, useCourse } from '../../hooks/queries';
import type { AppScreenProps, StudentCourseTab } from '../../navigation/types';
import { spacing } from '../../theme';
import { StudentAssignmentsTab } from './course/AssignmentsTab';
import { StudentAttendanceTab } from './course/AttendanceTab';
import { StudentGradesTab } from './course/GradesTab';
import { StudentOverviewTab } from './course/OverviewTab';

export function StudentCourseScreen({ route, navigation }: AppScreenProps<'StudentCourse'>) {
  const { courseId } = route.params;
  const [tab, setTab] = useState<StudentCourseTab>(route.params.tab ?? 'overview');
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
      navigation.setOptions({ title: course.data.courseCode });
    }
  }, [course.data, navigation]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['course', courseId] }),
        queryClient.invalidateQueries({ queryKey: qk.mySubmissions }),
      ]);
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
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <CourseHeader course={course.data} />
      <View style={styles.tabs}>
        <Segmented<StudentCourseTab>
          value={tab}
          onChange={setTab}
          options={[
            { value: 'overview', label: 'Tổng quan' },
            { value: 'assignments', label: 'Bài tập' },
            { value: 'attendance', label: 'Điểm danh' },
            { value: 'grades', label: 'Điểm' },
          ]}
        />
      </View>
      {tab === 'overview' ? <StudentOverviewTab courseId={courseId} /> : null}
      {tab === 'assignments' ? <StudentAssignmentsTab courseId={courseId} /> : null}
      {tab === 'attendance' ? <StudentAttendanceTab courseId={courseId} /> : null}
      {tab === 'grades' ? <StudentGradesTab courseId={courseId} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabs: { flexGrow: 1, marginVertical: spacing.xs },
});
