import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Settings2, Users } from 'lucide-react-native';
import { coursesApi } from '../../../api/courses';
import { AppText } from '../../../components/ui/AppText';
import { Avatar } from '../../../components/ui/Avatar';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { SearchBar } from '../../../components/ui/Controls';
import { Divider, IconButton } from '../../../components/ui/Layout';
import { EmptyState, ErrorState, ListSkeleton } from '../../../components/ui/States';
import { GRADE_COMPONENT_TYPES } from '../../../constants';
import { qk, useCourse } from '../../../hooks/queries';
import type { AppStackParamList } from '../../../navigation/types';
import { colors, spacing } from '../../../theme';

const PAGE_SIZE = 20;

/** Cấu trúc điểm + danh sách SV; chọn SV để xem/nhập điểm từng đầu điểm. */
export function LecturerGradesTab({ courseId }: { courseId: string }) {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const course = useCourse(courseId);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const roster = useQuery({
    queryKey: [...qk.roster(courseId), page, debounced],
    queryFn: () => coursesApi.students(courseId, { page, limit: PAGE_SIZE, search: debounced || undefined }),
    placeholderData: keepPreviousData,
  });
  const components = course.data?.gradeComponents ?? [];
  const pagination = roster.data?.pagination;

  return (
    <View style={styles.root}>
      <Card>
        <View style={styles.head}>
          <AppText variant="h3">Cấu trúc điểm</AppText>
          <Button
            title="Chỉnh sửa"
            icon={Settings2}
            size="sm"
            variant="ghost"
            onPress={() => navigation.navigate('GradeConfig', { courseId })}
          />
        </View>
        <View style={styles.components}>
          {components.map(c => (
            <View key={c._id ?? c.name} style={styles.component}>
              <AppText variant="caption" numberOfLines={1} style={styles.flex}>
                {c.name}
              </AppText>
              <AppText variant="small" muted>
                {GRADE_COMPONENT_TYPES[c.type]}
              </AppText>
              <Badge label={`${c.weight}%`} tone={c.isMandatory ? 'primary' : 'neutral'} />
            </View>
          ))}
        </View>
        <AppText variant="small" muted style={styles.note}>
          Điểm danh tự tính từ dữ liệu điểm danh; Bài tập mặc định là trung bình các bài đã chấm nếu chưa nhập tay. Nhập
          điểm Cuối kỳ sẽ khóa các đầu điểm khác.
        </AppText>
      </Card>

      <SearchBar value={search} onChangeText={setSearch} placeholder="Tìm sinh viên để nhập điểm" />
      {roster.isLoading ? (
        <ListSkeleton rows={5} />
      ) : roster.error ? (
        <ErrorState error={roster.error} onRetry={() => roster.refetch()} compact />
      ) : !roster.data?.items.length ? (
        <EmptyState compact icon={Users} title={debounced ? 'Không tìm thấy sinh viên' : 'Lớp chưa có sinh viên'} />
      ) : (
        <Card padded={false}>
          {roster.data.items.map((e, index) => (
            <View key={e.id}>
              {index > 0 ? <Divider /> : null}
              <Card
                flat
                onPress={() =>
                  navigation.navigate('StudentGrade', {
                    courseId,
                    studentId: e.student._id,
                    studentName: e.student.fullName,
                    userCode: e.student.userCode,
                  })
                }
                accessibilityLabel={`Bảng điểm ${e.student.fullName ?? ''}`}>
                <View style={styles.row}>
                  <Avatar name={e.student.fullName} size={34} />
                  <View style={styles.flex}>
                    <AppText variant="bodyStrong" numberOfLines={1}>
                      {e.student.fullName ?? '—'}
                    </AppText>
                    <AppText variant="caption" secondary>
                      {e.student.userCode}
                    </AppText>
                  </View>
                  <ChevronRight size={18} color={colors.textMuted} />
                </View>
              </Card>
            </View>
          ))}
        </Card>
      )}
      {pagination && pagination.totalPages > 1 ? (
        <View style={styles.pager}>
          <IconButton icon={ChevronLeft} label="Trang trước" disabled={page <= 1} onPress={() => setPage(p => p - 1)} />
          <AppText variant="captionStrong">
            Trang {pagination.page}/{pagination.totalPages}
          </AppText>
          <IconButton icon={ChevronRight} label="Trang sau" disabled={page >= pagination.totalPages} onPress={() => setPage(p => p + 1)} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  flex: { flex: 1 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  components: { gap: spacing.sm, marginTop: spacing.sm },
  component: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  note: { marginTop: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  pager: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.lg },
});
