import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { BookMarked, CalendarRange, ChevronDown, ChevronUp, UserRound } from 'lucide-react-native';
import { colors, radius, spacing } from '../../theme';
import type { Course } from '../../types/models';
import { lecturerName } from '../../utils/entity';
import { AppText } from '../ui/AppText';
import { courseAccent } from '../CourseCard';

/** Banner thông tin lớp học phần, dùng chung cho SV và GV. */
export function CourseHeader({ course, extra }: { course: Course; extra?: React.ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  const accent = courseAccent(course.courseCode ?? '');
  const lecturer = lecturerName(course);
  return (
    <View style={[styles.banner, { backgroundColor: accent }]}>
      <View style={styles.circle} />
      <View style={styles.codeRow}>
        <View style={styles.code}>
          <AppText variant="captionStrong" color={colors.textInverse}>
            {course.courseCode}
          </AppText>
        </View>
        {course.semester ? (
          <AppText variant="caption" color="#E5ECFF">
            {course.semester}
          </AppText>
        ) : null}
      </View>
      <AppText variant="h1" color={colors.textInverse} numberOfLines={3}>
        {course.courseName}
      </AppText>
      <View style={styles.metaRow}>
        {lecturer ? (
          <View style={styles.meta}>
            <UserRound size={14} color="#E5ECFF" />
            <AppText variant="caption" color="#E5ECFF">
              {lecturer}
            </AppText>
          </View>
        ) : null}
        <View style={styles.meta}>
          <BookMarked size={14} color="#E5ECFF" />
          <AppText variant="caption" color="#E5ECFF">
            {course.credits} tín chỉ
          </AppText>
        </View>
        {course.gradeComponents?.length ? (
          <View style={styles.meta}>
            <CalendarRange size={14} color="#E5ECFF" />
            <AppText variant="caption" color="#E5ECFF">
              {course.gradeComponents.length} đầu điểm
            </AppText>
          </View>
        ) : null}
      </View>
      {course.description ? (
        <Pressable
          onPress={() => setExpanded(v => !v)}
          accessibilityRole="button"
          accessibilityLabel={expanded ? 'Thu gọn mô tả' : 'Xem mô tả lớp học'}
          style={styles.desc}>
          <AppText variant="caption" color={colors.textInverse} numberOfLines={expanded ? undefined : 2} style={styles.flex}>
            {course.description}
          </AppText>
          {expanded ? <ChevronUp size={16} color="#E5ECFF" /> : <ChevronDown size={16} color="#E5ECFF" />}
        </Pressable>
      ) : null}
      {extra}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  banner: { borderRadius: radius.xl, padding: spacing.xl, gap: spacing.sm, overflow: 'hidden' },
  circle: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    right: -50,
    top: -70,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  codeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  code: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.sm },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  desc: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
    marginTop: spacing.xs,
    backgroundColor: 'rgba(255,255,255,0.12)',
    padding: spacing.sm,
    borderRadius: radius.sm,
  },
});
