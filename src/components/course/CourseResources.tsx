import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { FileText, FolderOpen, Megaphone } from 'lucide-react-native';
import { coursesApi } from '../../api/courses';
import { qk } from '../../hooks/queries';
import { colors, spacing } from '../../theme';
import type { Announcement, Material, Syllabus } from '../../types/models';
import { formatDateTime, formatRelative } from '../../utils/date';
import { AppText } from '../ui/AppText';
import { Card } from '../ui/Card';
import { SectionHeader } from '../ui/Layout';
import { EmptyState, ErrorState, Skeleton } from '../ui/States';
import { FileTile } from '../FileViews';

export function useCourseResources(courseId: string) {
  const announcements = useQuery({ queryKey: qk.announcements(courseId), queryFn: () => coursesApi.announcements(courseId) });
  const materials = useQuery({ queryKey: qk.materials(courseId), queryFn: () => coursesApi.materials(courseId) });
  const syllabus = useQuery({ queryKey: qk.syllabus(courseId), queryFn: () => coursesApi.syllabus(courseId) });
  return {
    announcements,
    materials,
    syllabus,
    refetch: () => Promise.all([announcements.refetch(), materials.refetch(), syllabus.refetch()]),
  };
}

/** Xem trước 2 thông báo mới nhất + nút "Xem tất cả". */
export function AnnouncementPreview({
  items,
  isLoading,
  error,
  onRetry,
  onSeeAll,
  action,
}: {
  items: Announcement[] | undefined;
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
  onSeeAll: () => void;
  action?: React.ReactNode;
}) {
  const latest = [...(items ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 2);
  return (
    <View style={styles.section}>
      <SectionHeader
        title="Thông báo lớp"
        subtitle={items?.length ? `${items.length} thông báo` : undefined}
        actionLabel={items?.length ? 'Xem tất cả' : undefined}
        onAction={onSeeAll}
      />
      {action}
      {isLoading ? (
        <Skeleton height={72} />
      ) : error ? (
        <ErrorState error={error} onRetry={onRetry} compact />
      ) : latest.length === 0 ? (
        <EmptyState compact icon={Megaphone} title="Chưa có thông báo" />
      ) : (
        latest.map(a => (
          <Card key={a._id} onPress={onSeeAll} accessibilityLabel={`Thông báo: ${a.content}`}>
            <AppText variant="small" muted>
              {formatRelative(a.createdAt)}
            </AppText>
            <AppText numberOfLines={4} style={styles.mt}>
              {a.content}
            </AppText>
          </Card>
        ))
      )}
    </View>
  );
}

export function SyllabusBlock({
  syllabus,
  isLoading,
  error,
  onRetry,
  onOptions,
  action,
}: {
  syllabus: Syllabus | null | undefined;
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
  onOptions?: () => void;
  action?: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <SectionHeader title="Đề cương học phần" subtitle={syllabus ? `Phiên bản ${syllabus.version}` : undefined} />
      {isLoading ? (
        <Skeleton height={64} />
      ) : error ? (
        <ErrorState error={error} onRetry={onRetry} compact />
      ) : syllabus ? (
        <FileTile
          name={syllabus.title}
          url={syllabus.fileUrl}
          meta={`Cập nhật ${formatDateTime(syllabus.updatedAt ?? syllabus.createdAt)}`}
          onOptions={onOptions}
        />
      ) : (
        <EmptyState compact icon={FileText} title="Chưa có đề cương" />
      )}
      {action}
    </View>
  );
}

export function MaterialsBlock({
  materials,
  isLoading,
  error,
  onRetry,
  onOptions,
  action,
}: {
  materials: Material[] | undefined;
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
  onOptions?: (material: Material) => void;
  action?: React.ReactNode;
}) {
  const sorted = [...(materials ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <View style={styles.section}>
      <SectionHeader title="Tài liệu học tập" subtitle={sorted.length ? `${sorted.length} tệp` : undefined} />
      {action}
      {isLoading ? (
        <Skeleton height={64} />
      ) : error ? (
        <ErrorState error={error} onRetry={onRetry} compact />
      ) : sorted.length === 0 ? (
        <EmptyState compact icon={FolderOpen} title="Chưa có tài liệu" />
      ) : (
        sorted.map(m => (
          <FileTile
            key={m._id}
            name={m.title}
            url={m.fileUrl}
            meta={`${(m.type || '').toUpperCase() || 'FILE'} · ${formatDateTime(m.createdAt)}`}
            onOptions={onOptions ? () => onOptions(m) : undefined}
          />
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  mt: { marginTop: 4, color: colors.text },
});
