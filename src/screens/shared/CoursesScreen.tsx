import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { BookOpen, EllipsisVertical, Pencil, Plus, SlidersHorizontal, Trash2 } from 'lucide-react-native';
import { coursesApi } from '../../api/courses';
import { CourseCard } from '../../components/CourseCard';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { ChipGroup, SearchBar } from '../../components/ui/Controls';
import { IconButton } from '../../components/ui/Layout';
import { EmptyState, ErrorState, ListSkeleton } from '../../components/ui/States';
import { useStudentCounts, useAllAssignments, useCourses, useMySubmissions, qk } from '../../hooks/queries';
import type { AppStackParamList } from '../../navigation/types';
import { useAuthStore } from '../../store/authStore';
import { colors, spacing } from '../../theme';
import type { Course } from '../../types/models';
import { idOf } from '../../utils/entity';
import { semesterSortKey } from '../../utils/grade';
import { toast } from '../../utils/toast';
import { normalizeSearch } from '../../utils/text';
import { dialog } from '../../components/ui/Dialogs';

type Nav = NativeStackNavigationProp<AppStackParamList>;


export function CoursesScreen() {
  const navigation = useNavigation<Nav>();
  const lecturer = useAuthStore(s => s.user?.role === 'LECTURER');
  const queryClient = useQueryClient();
  const coursesQuery = useCourses();
  const courses = useMemo(() => coursesQuery.data?.items ?? [], [coursesQuery.data]);
  const [search, setSearch] = useState('');
  const [semester, setSemester] = useState('all');

  // SV: tiến độ = số bài đã nộp / tổng số bài của lớp.
  const assignments = useAllAssignments(lecturer ? [] : courses);
  const mySubmissions = useMySubmissions(!lecturer);
  // GV: sĩ số từng lớp.
  const counts = useStudentCounts(lecturer ? courses.map(c => c._id) : []);

  const progress = useMemo(() => {
    const submitted = new Set((mySubmissions.data ?? []).map(s => idOf(s.assignment as string)));
    const map: Record<string, { done: number; total: number }> = {};
    assignments.assignments.forEach(a => {
      const key = a.course._id;
      map[key] ??= { done: 0, total: 0 };
      map[key].total += 1;
      if (submitted.has(a._id)) {
        map[key].done += 1;
      }
    });
    return map;
  }, [assignments.assignments, mySubmissions.data]);

  const semesters = useMemo(
    () =>
      Array.from(new Set(courses.map(c => c.semester).filter(Boolean) as string[])).sort(
        (a, b) => semesterSortKey(b) - semesterSortKey(a),
      ),
    [courses],
  );

  const filtered = useMemo(() => {
    const q = normalizeSearch(search.trim());
    return courses.filter(c => {
      const matchSearch = !q || normalizeSearch(`${c.courseName} ${c.courseCode}`).includes(q);
      const matchSemester = semester === 'all' || c.semester === semester;
      return matchSearch && matchSemester;
    });
  }, [courses, search, semester]);

  const remove = useMutation({
    mutationFn: (id: string) => coursesApi.remove(id),
    onSuccess: () => {
      toast.success('Đã xóa lớp học phần');
      queryClient.invalidateQueries({ queryKey: qk.courses });
    },
    onError: error => toast.error(error, 'Xóa lớp thất bại'),
  });

  const openOptions = (course: Course) => {
    dialog.actions({
      title: course.courseName,
      subtitle: course.courseCode,
      actions: [
        { label: 'Sửa thông tin', icon: Pencil, onPress: () => navigation.navigate('CourseForm', { courseId: course._id }) },
        { label: 'Cấu trúc điểm', icon: SlidersHorizontal, onPress: () => navigation.navigate('GradeConfig', { courseId: course._id }) },
        {
          label: 'Xóa lớp',
          icon: Trash2,
          destructive: true,
          onPress: () =>
            dialog.confirm({
              title: 'Xóa lớp học phần?',
              message: `"${course.courseName}" sẽ bị xóa vĩnh viễn. Thao tác không thể hoàn tác.`,
              destructive: true,
              onConfirm: () => remove.mutate(course._id),
            }),
        },
      ],
    });
  };

  const refresh = () => {
    coursesQuery.refetch();
    if (lecturer) {
      counts.refetch();
    } else {
      assignments.refetch();
      mySubmissions.refetch();
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.flex}>
          <AppText variant="h1">{lecturer ? 'Lớp giảng dạy' : 'Lớp học của tôi'}</AppText>
          <AppText variant="caption" secondary>
            {courses.length} lớp học phần
          </AppText>
        </View>
        {lecturer ? (
          <Button title="Tạo lớp" size="sm" icon={Plus} onPress={() => navigation.navigate('CourseForm')} />
        ) : null}
      </View>
      <View style={styles.tools}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Tìm theo tên hoặc mã lớp" />
        {semesters.length > 1 ? (
          <ChipGroup
            value={semester}
            onChange={setSemester}
            options={[{ value: 'all', label: 'Tất cả học kỳ' }, ...semesters.map(s => ({ value: s, label: s }))]}
          />
        ) : null}
      </View>
      {coursesQuery.isLoading ? (
        <View style={styles.pad}>
          <ListSkeleton rows={4} />
        </View>
      ) : coursesQuery.error ? (
        <ErrorState error={coursesQuery.error} onRetry={refresh} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item._id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={coursesQuery.isRefetching}
              onRefresh={refresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon={BookOpen}
              title={courses.length ? 'Không có lớp phù hợp' : 'Chưa có lớp học phần'}
              description={
                courses.length
                  ? 'Thử đổi từ khóa hoặc học kỳ.'
                  : lecturer
                  ? 'Tạo lớp học phần đầu tiên để bắt đầu giảng dạy.'
                  : 'Bạn sẽ thấy lớp tại đây khi giảng viên thêm bạn vào lớp.'
              }
              actionLabel={lecturer && !courses.length ? 'Tạo lớp' : undefined}
              onAction={lecturer ? () => navigation.navigate('CourseForm') : undefined}
            />
          }
          renderItem={({ item }) => (
            <CourseCard
              course={item}
              studentCount={lecturer ? counts.counts[item._id] : undefined}
              progress={lecturer ? undefined : progress[item._id] ?? { done: 0, total: 0 }}
              onPress={() =>
                lecturer
                  ? navigation.navigate('LecturerCourse', { courseId: item._id })
                  : navigation.navigate('StudentCourse', { courseId: item._id })
              }
              right={
                lecturer ? (
                  <IconButton
                    icon={EllipsisVertical}
                    label={`Tùy chọn lớp ${item.courseName}`}
                    color={colors.textSecondary}
                    onPress={() => openOptions(item)}
                  />
                ) : undefined
              }
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  tools: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.md },
  pad: { padding: spacing.lg },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxxl, gap: spacing.md },
});
