import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BellOff, CheckCheck } from 'lucide-react-native';
import { notificationsApi } from '../../api/academic';
import { AppText } from '../../components/ui/AppText';
import { Badge } from '../../components/ui/Badge';
import { ChipGroup } from '../../components/ui/Controls';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, ListSkeleton } from '../../components/ui/States';
import { NOTIFICATION_META } from '../../constants';
import { qk } from '../../hooks/queries';
import { notificationTarget } from '../../navigation/notificationTarget';
import type { AppStackParamList } from '../../navigation/types';
import { useAuthStore } from '../../store/authStore';
import { colors, radius, spacing } from '../../theme';
import type { AppNotification } from '../../types/models';
import { formatRelative } from '../../utils/date';
import { toast } from '../../utils/toast';

const PAGE_SIZE = 15;
type Filter = 'all' | 'unread';

export function NotificationsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const role = useAuthStore(s => s.user?.role ?? 'STUDENT');
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<Filter>('all');

  const query = useInfiniteQuery({
    queryKey: [...qk.notifications, filter],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      notificationsApi.list({ page: pageParam, limit: PAGE_SIZE, ...(filter === 'unread' ? { isRead: false } : {}) }),
    getNextPageParam: last => (last.pagination.page < last.pagination.totalPages ? last.pagination.page + 1 : undefined),
  });

  const items = useMemo(() => {
    const seen = new Set<string>();
    const out: AppNotification[] = [];
    query.data?.pages.forEach(page =>
      page.notifications.forEach(n => {
        if (!seen.has(n._id)) {
          seen.add(n._id);
          out.push(n);
        }
      }),
    );
    return out;
  }, [query.data]);
  const unreadCount = query.data?.pages[0]?.unreadCount ?? 0;

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: qk.notifications });
  };

  const markAll = useMutation({
    mutationFn: notificationsApi.markAllRead,
    onSuccess: res => {
      toast.success(`Đã đánh dấu ${res.modifiedCount} thông báo là đã đọc`);
      invalidate();
    },
    onError: error => toast.error(error),
  });

  const remove = useMutation({
    mutationFn: (id: string) => notificationsApi.remove(id),
    onSuccess: () => {
      toast.success('Đã xóa thông báo');
      invalidate();
    },
    onError: error => toast.error(error),
  });

  const open = async (item: AppNotification) => {
    if (!item.isRead) {
      notificationsApi
        .markRead(item._id)
        .then(invalidate)
        .catch(() => undefined);
    }
    const target = notificationTarget(item, role);
    if (target) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (navigation.navigate as any)(target.screen, target.params);
    }
  };

  const confirmDelete = (item: AppNotification) => {
    Alert.alert('Xóa thông báo?', item.title, [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: () => remove.mutate(item._id) },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.flex}>
          <AppText variant="h1">Thông báo</AppText>
          <AppText variant="caption" secondary>
            {unreadCount > 0 ? `${unreadCount} thông báo chưa đọc` : 'Bạn đã đọc hết thông báo'}
          </AppText>
        </View>
        <Button
          title="Đọc hết"
          size="sm"
          variant="secondary"
          icon={CheckCheck}
          disabled={unreadCount === 0}
          loading={markAll.isPending}
          onPress={() => markAll.mutate()}
        />
      </View>
      <View style={styles.filters}>
        <ChipGroup<Filter>
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'Tất cả' },
            { value: 'unread', label: 'Chưa đọc', count: unreadCount },
          ]}
        />
      </View>
      {query.isLoading ? (
        <View style={styles.pad}>
          <ListSkeleton rows={6} />
        </View>
      ) : query.error ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={item => item._id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={query.isRefetching && !query.isFetchingNextPage}
              onRefresh={() => {
                query.refetch();
                queryClient.invalidateQueries({ queryKey: qk.unread });
              }}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          onEndReachedThreshold={0.4}
          onEndReached={() => query.hasNextPage && !query.isFetchingNextPage && query.fetchNextPage()}
          ListEmptyComponent={
            <EmptyState
              icon={BellOff}
              title={filter === 'unread' ? 'Không có thông báo chưa đọc' : 'Chưa có thông báo'}
              description="Thông báo về bài tập, điểm số, tài liệu và phản hồi sẽ xuất hiện tại đây."
            />
          }
          ListFooterComponent={
            query.isFetchingNextPage ? <ActivityIndicator color={colors.primary} style={styles.footer} /> : null
          }
          renderItem={({ item }) => {
            const meta = NOTIFICATION_META[item.type] ?? { label: item.type, tone: 'neutral' as const };
            return (
              <Pressable
                onPress={() => open(item)}
                onLongPress={() => confirmDelete(item)}
                accessibilityRole="button"
                accessibilityLabel={`${item.isRead ? '' : 'Chưa đọc. '}${item.title}. ${item.message}`}
                accessibilityHint="Nhấn giữ để xóa"
                style={({ pressed }) => [styles.item, !item.isRead && styles.unread, pressed && styles.pressed]}>
                <View style={styles.itemTop}>
                  <Badge label={meta.label} tone={meta.tone} />
                  <AppText variant="small" muted>
                    {formatRelative(item.createdAt)}
                  </AppText>
                </View>
                <AppText variant="bodyStrong" style={styles.title}>
                  {item.title}
                </AppText>
                <AppText variant="caption" secondary numberOfLines={3}>
                  {item.message}
                </AppText>
                {!item.isRead ? <View style={styles.dot} /> : null}
              </Pressable>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  filters: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  pad: { padding: spacing.lg },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxxl, gap: spacing.sm },
  item: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  unread: { backgroundColor: '#F5F8FF', borderColor: '#CBD8FA' },
  pressed: { opacity: 0.9 },
  itemTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { marginTop: spacing.sm, marginBottom: 2 },
  dot: { position: 'absolute', top: spacing.lg, right: 6, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  footer: { marginVertical: spacing.lg },
});
