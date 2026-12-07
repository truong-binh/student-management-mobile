import React, { useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Megaphone, Send, Trash2 } from 'lucide-react-native';
import { coursesApi } from '../../api/courses';
import { AppText } from '../../components/ui/AppText';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { IconButton } from '../../components/ui/Layout';
import { EmptyState, ErrorState, ListSkeleton } from '../../components/ui/States';
import { TextField } from '../../components/ui/TextField';
import { ANNOUNCEMENT_MAX_LENGTH } from '../../constants';
import { qk, useCourse } from '../../hooks/queries';
import type { AppScreenProps } from '../../navigation/types';
import { useAuthStore } from '../../store/authStore';
import { colors, spacing } from '../../theme';
import type { Announcement } from '../../types/models';
import { formatDateTime, formatRelative } from '../../utils/date';
import { lecturerName } from '../../utils/entity';
import { toast } from '../../utils/toast';

function authorName(a: Announcement, fallback: string) {
  if (a.createdBy && typeof a.createdBy === 'object') {
    return a.createdBy.fullName ?? a.createdBy.name ?? fallback;
  }
  return fallback;
}

export function AnnouncementsScreen({ route, navigation }: AppScreenProps<'Announcements'>) {
  const { courseId } = route.params;
  const lecturer = useAuthStore(s => s.user?.role === 'LECTURER');
  const queryClient = useQueryClient();
  const course = useCourse(courseId);
  const query = useQuery({ queryKey: qk.announcements(courseId), queryFn: () => coursesApi.announcements(courseId) });
  const [content, setContent] = useState('');

  React.useLayoutEffect(() => {
    if (course.data) {
      navigation.setOptions({ title: `Thông báo · ${course.data.courseCode}` });
    }
  }, [course.data, navigation]);

  const create = useMutation({
    mutationFn: () => coursesApi.createAnnouncement(courseId, content.trim()),
    onSuccess: () => {
      setContent('');
      toast.success('Đã đăng thông báo', 'Sinh viên trong lớp sẽ nhận được thông báo.');
      queryClient.invalidateQueries({ queryKey: qk.announcements(courseId) });
    },
    onError: error => toast.error(error, 'Đăng thông báo thất bại'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => coursesApi.deleteAnnouncement(courseId, id),
    onSuccess: () => {
      toast.success('Đã xóa thông báo');
      queryClient.invalidateQueries({ queryKey: qk.announcements(courseId) });
    },
    onError: error => toast.error(error, 'Xóa thất bại'),
  });

  const fallbackAuthor = lecturerName(course.data) || 'Giảng viên';
  const items = [...(query.data ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <FlatList
      style={styles.root}
      data={items}
      keyExtractor={item => item._id}
      contentContainerStyle={styles.list}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          refreshing={query.isRefetching}
          onRefresh={() => query.refetch()}
          colors={[colors.primary]}
          tintColor={colors.primary}
        />
      }
      ListHeaderComponent={
        <View style={styles.header}>
          {course.data ? (
            <AppText variant="caption" secondary>
              {course.data.courseCode} · {course.data.courseName}
            </AppText>
          ) : null}
          {lecturer ? (
            <Card>
              <TextField
                label="Thông báo mới"
                value={content}
                onChangeText={setContent}
                placeholder="Nhập nội dung gửi tới cả lớp…"
                multiline
                maxLength={ANNOUNCEMENT_MAX_LENGTH}
                showCounter
              />
              <Button
                title="Đăng thông báo"
                icon={Send}
                onPress={() => create.mutate()}
                loading={create.isPending}
                disabled={!content.trim()}
              />
            </Card>
          ) : null}
          {query.isLoading ? <ListSkeleton rows={3} /> : null}
          {query.error ? <ErrorState error={query.error} onRetry={() => query.refetch()} compact /> : null}
        </View>
      }
      ListEmptyComponent={
        query.isLoading || query.error ? null : (
          <EmptyState icon={Megaphone} title="Chưa có thông báo" description="Thông báo của giảng viên sẽ hiển thị tại đây." />
        )
      }
      renderItem={({ item }) => {
        const author = authorName(item, fallbackAuthor);
        return (
          <Card>
            <View style={styles.itemTop}>
              <Avatar name={author} size={36} />
              <View style={styles.flex}>
                <AppText variant="bodyStrong">{author}</AppText>
                <AppText variant="small" muted>
                  {formatRelative(item.createdAt)} · {formatDateTime(item.createdAt)}
                </AppText>
              </View>
              {lecturer ? (
                <IconButton
                  icon={Trash2}
                  label="Xóa thông báo"
                  color={colors.danger}
                  onPress={() =>
                    Alert.alert('Xóa thông báo?', 'Thông báo sẽ bị xóa khỏi lớp.', [
                      { text: 'Hủy', style: 'cancel' },
                      { text: 'Xóa', style: 'destructive', onPress: () => remove.mutate(item._id) },
                    ])
                  }
                />
              ) : null}
            </View>
            <AppText style={styles.content} selectable>
              {item.content}
            </AppText>
          </Card>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  list: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl },
  header: { gap: spacing.md },
  flex: { flex: 1 },
  itemTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  content: { marginTop: spacing.md },
});
