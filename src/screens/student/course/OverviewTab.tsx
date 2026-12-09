import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CalendarCheck, CalendarX2, Percent } from 'lucide-react-native';
import { StatTile } from '../../../components/ui/Blocks';
import { AnnouncementPreview, MaterialsBlock, SyllabusBlock, useCourseResources } from '../../../components/course/CourseResources';
import { useMyAttendance } from '../../../hooks/queries';
import type { AppStackParamList } from '../../../navigation/types';
import { spacing } from '../../../theme';

export function StudentOverviewTab({ courseId }: { courseId: string }) {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const resources = useCourseResources(courseId);
  const attendance = useMyAttendance(courseId);
  const summary = attendance.data?.summary;
  // Cùng công thức với Web: tỉ lệ có mặt = (tổng − vắng) / tổng.
  const rate = summary && summary.total > 0 ? Math.round(((summary.total - summary.absent) / summary.total) * 100) : null;

  return (
    <View style={styles.root}>
      <View style={styles.tiles}>
        <StatTile label="Buổi đã ghi nhận" value={attendance.isLoading ? '…' : summary?.total ?? 0} icon={CalendarCheck} tone="primary" />
        <StatTile label="Buổi vắng" value={attendance.isLoading ? '…' : summary?.absent ?? 0} icon={CalendarX2} tone="danger" />
        <StatTile label="Chuyên cần" value={rate === null ? '—' : `${rate}%`} icon={Percent} tone="success" />
      </View>
      <AnnouncementPreview
        items={resources.announcements.data}
        isLoading={resources.announcements.isLoading}
        error={resources.announcements.error}
        onRetry={() => resources.announcements.refetch()}
        onSeeAll={() => navigation.navigate('Announcements', { courseId })}
      />
      <SyllabusBlock
        syllabus={resources.syllabus.data}
        isLoading={resources.syllabus.isLoading}
        error={resources.syllabus.error}
        onRetry={() => resources.syllabus.refetch()}
      />
      <MaterialsBlock
        materials={resources.materials.data}
        isLoading={resources.materials.isLoading}
        error={resources.materials.error}
        onRetry={() => resources.materials.refetch()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  tiles: { flexDirection: 'row', gap: spacing.sm },
});
