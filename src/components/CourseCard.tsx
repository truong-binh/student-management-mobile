/* eslint-disable no-bitwise -- hash mã lớp ra màu */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BookOpen, UserRound, Users } from 'lucide-react-native';
import { colors, radius, spacing } from '../theme';
import type { Course } from '../types/models';
import { lecturerName } from '../utils/entity';
import { AppText } from './ui/AppText';
import { Badge } from './ui/Badge';
import { Card } from './ui/Card';
import { ProgressBar } from './ui/Controls';

const ACCENTS = ['#2453D6', '#7C3AED', '#0891B2', '#16A34A', '#EA580C', '#DB2777'];

export function courseAccent(code: string) {
  let h = 0;
  for (let i = 0; i < code.length; i++) {
    h = (h * 17 + code.charCodeAt(i)) | 0;
  }
  return ACCENTS[Math.abs(h) % ACCENTS.length];
}

export function CourseCard({
  course,
  onPress,
  progress,
  studentCount,
  right,
}: {
  course: Course;
  onPress: () => void;
  /** Tiến độ nộp bài (SV) — { done, total }. */
  progress?: { done: number; total: number };
  studentCount?: number;
  right?: React.ReactNode;
}) {
  const accent = courseAccent(course.courseCode ?? '');
  const lecturer = lecturerName(course);
  return (
    <Card onPress={onPress} padded={false} accessibilityLabel={`Lớp ${course.courseName}`}>
      <View style={[styles.stripe, { backgroundColor: accent }]} />
      <View style={styles.body}>
        <View style={styles.top}>
          <View style={[styles.icon, { backgroundColor: accent + '1A' }]}>
            <BookOpen size={20} color={accent} />
          </View>
          <View style={styles.flex}>
            <AppText variant="captionStrong" color={accent}>
              {course.courseCode}
            </AppText>
            <AppText variant="h3" numberOfLines={2}>
              {course.courseName}
            </AppText>
          </View>
          {right}
        </View>
        <View style={styles.meta}>
          {course.semester ? <Badge label={course.semester} tone="neutral" /> : null}
          <Badge label={`${course.credits} tín chỉ`} tone="primary" />
          {typeof studentCount === 'number' ? <Badge label={`${studentCount} SV`} tone="success" icon={Users} /> : null}
        </View>
        {lecturer ? (
          <View style={styles.lecturer}>
            <UserRound size={14} color={colors.textMuted} />
            <AppText variant="caption" secondary numberOfLines={1}>
              {lecturer}
            </AppText>
          </View>
        ) : null}
        {progress ? (
          <View style={styles.progress}>
            <View style={styles.progressLabel}>
              <AppText variant="small" secondary>
                Tiến độ nộp bài
              </AppText>
              <AppText variant="small" secondary>
                {progress.done}/{progress.total}
              </AppText>
            </View>
            <ProgressBar value={progress.total ? progress.done / progress.total : 0} tone="success" height={6} />
          </View>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  stripe: { height: 4, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  body: { padding: spacing.lg, gap: spacing.md },
  top: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  icon: { width: 42, height: 42, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  meta: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  lecturer: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  progress: { gap: 6 },
  progressLabel: { flexDirection: 'row', justifyContent: 'space-between' },
});
