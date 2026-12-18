/* eslint-disable no-bitwise -- hash mã lớp ra màu */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BookOpen, Users } from 'lucide-react-native';
import { colors, radius, spacing } from '../theme';
import type { Course } from '../types/models';
import { lecturerName } from '../utils/entity';
import { AppText } from './ui/AppText';
import { Card } from './ui/Card';
import { ProgressBar } from './ui/Controls';

const ACCENTS = ['#B71C1C', '#3182CE', '#805AD5', '#D69E2E', '#38B2AC', '#5A67D8', '#ED64A6', '#C53030'];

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
      <View style={[styles.header, { backgroundColor: accent }]}>
        <BookOpen size={16} color={colors.textInverse} strokeWidth={2.25} />
        <AppText variant="captionStrong" color={colors.textInverse} numberOfLines={1} style={styles.flex}>
          {course.courseCode}
        </AppText>
        {course.semester ? (
          <AppText variant="small" color={colors.textInverse} numberOfLines={1} style={styles.semester}>
            {course.semester}
          </AppText>
        ) : null}
      </View>
      <View style={styles.body}>
        <View style={styles.top}>
          <AppText variant="h3" numberOfLines={2} style={styles.flex}>
            {course.courseName}
          </AppText>
          {right}
        </View>
        <View style={styles.meta}>
          <AppText variant="caption" secondary>
            {course.credits} tín chỉ
          </AppText>
          {typeof studentCount === 'number' ? (
            <>
              <View style={styles.dot} />
              <Users size={13} color={colors.textMuted} />
              <AppText variant="caption" secondary>
                {studentCount} sinh viên
              </AppText>
            </>
          ) : null}
        </View>
        {lecturer ? (
          <View style={styles.lecturer}>
            <View style={styles.gv}>
              <AppText variant="small" color={colors.primary} style={styles.gvText}>
                GV
              </AppText>
            </View>
            <AppText variant="caption" secondary numberOfLines={1} style={styles.flex}>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  semester: { opacity: 0.9 },
  body: { padding: spacing.lg, paddingTop: spacing.md, gap: spacing.sm },
  top: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  dot: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.textMuted, marginHorizontal: 2 },
  lecturer: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 2 },
  gv: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gvText: { fontWeight: '700' },
  progress: { gap: 6 },
  progressLabel: { flexDirection: 'row', justifyContent: 'space-between' },
});
