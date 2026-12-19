import React, { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CalendarCheck, CalendarX2, ChevronLeft, ChevronRight, Clock } from 'lucide-react-native';
import { AppText } from '../../components/ui/AppText';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { ProgressBar } from '../../components/ui/Controls';
import { IconButton } from '../../components/ui/Layout';
import { EmptyState, ErrorState, ListSkeleton } from '../../components/ui/States';
import { courseAccent } from '../../components/CourseCard';
import { StudentAssignmentState, useLecturerOverview, useStudentOverview } from '../../hooks/overview';
import type { AppStackParamList } from '../../navigation/types';
import { useAuthStore } from '../../store/authStore';
import { colors, radius, spacing, Tone, toneColors } from '../../theme';
import { dayjs, formatTime } from '../../utils/date';

type Nav = NativeStackNavigationProp<AppStackParamList>;

interface CalendarEvent {
  id: string;
  courseId: string;
  courseCode: string;
  courseName: string;
  title: string;
  dueDate: string;
  tone: Tone;
  status: string;
  detail?: string;
  /** GV: tỉ lệ đã nộp (0–1), hiện thanh tiến độ như Web. */
  progress?: number;
  /** SV: mô tả bài tập, hiện ở mục "Ghi chú" như Web. */
  note?: string;
}

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

const STUDENT_STATE: Record<StudentAssignmentState, { label: string; tone: Tone }> = {
  open: { label: 'Chưa nộp', tone: 'warning' },
  submitted: { label: 'Đã nộp', tone: 'info' },
  graded: { label: 'Đã chấm', tone: 'success' },
  overdue: { label: 'Quá hạn', tone: 'danger' },
};

interface ScheduleData {
  events: CalendarEvent[];
  isLoading: boolean;
  error: unknown;
  refetch: () => Promise<unknown>;
}

function StudentSchedule() {
  const overview = useStudentOverview();
  const events = useMemo<CalendarEvent[]>(
    () =>
      overview.items.map(item => ({
        id: item._id,
        courseId: item.course._id,
        courseCode: item.course.courseCode,
        courseName: item.course.courseName,
        title: item.title,
        dueDate: item.dueDate,
        tone: STUDENT_STATE[item.state].tone,
        status: STUDENT_STATE[item.state].label,
        note: item.description?.trim() || undefined,
      })),
    [overview.items],
  );
  return (
    <ScheduleView
      lecturer={false}
      data={{ events, isLoading: overview.isLoading, error: overview.error, refetch: overview.refetch }}
    />
  );
}

function LecturerSchedule() {
  const overview = useLecturerOverview();
  const events = useMemo<CalendarEvent[]>(() => {
    const now = dayjs();
    return overview.assignments.map(a => {
      const subs = overview.submissionsByAssignment[a._id] ?? [];
      const total = overview.studentCounts[a.course._id] ?? 0;
      const closed = dayjs(a.dueDate).isBefore(now);
      // Như Web: đủ bài nộp → "Hoàn tất"; hết hạn → "Đã đóng"
      const done = total > 0 && subs.length >= total;
      return {
        id: a._id,
        courseId: a.course._id,
        courseCode: a.course.courseCode,
        courseName: a.course.courseName,
        title: a.title,
        dueDate: a.dueDate,
        tone: done ? 'success' : closed ? 'neutral' : 'primary',
        status: done ? 'Hoàn tất' : closed ? 'Đã đóng' : 'Đang mở',
        detail: `${subs.length}/${total} bài đã nộp`,
        progress: total ? subs.length / total : 0,
      };
    });
  }, [overview.assignments, overview.submissionsByAssignment, overview.studentCounts]);
  return (
    <ScheduleView
      lecturer
      data={{ events, isLoading: overview.isLoading, error: overview.error, refetch: overview.refetch }}
    />
  );
}

export function ScheduleScreen() {
  const lecturer = useAuthStore(s => s.user?.role === 'LECTURER');
  return lecturer ? <LecturerSchedule /> : <StudentSchedule />;
}

function ScheduleView({ lecturer, data }: { lecturer: boolean; data: ScheduleData }) {
  const navigation = useNavigation<Nav>();
  const { events, isLoading, error, refetch } = data;
  const [month, setMonth] = useState(() => dayjs().startOf('month'));
  const [selected, setSelected] = useState(() => dayjs().format('YYYY-MM-DD'));
  const [refreshing, setRefreshing] = useState(false);

  const byDay = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    events.forEach(e => {
      const key = dayjs(e.dueDate).format('YYYY-MM-DD');
      (map[key] ??= []).push(e);
    });
    Object.values(map).forEach(list => list.sort((a, b) => dayjs(a.dueDate).valueOf() - dayjs(b.dueDate).valueOf()));
    return map;
  }, [events]);

  const cells = useMemo(() => {
    const first = month.startOf('month');
    const offset = (first.day() + 6) % 7; // Thứ 2 là cột đầu
    const start = first.subtract(offset, 'day');
    return Array.from({ length: 42 }, (_, i) => start.add(i, 'day'));
  }, [month]);

  const monthCount = useMemo(
    () => events.filter(e => dayjs(e.dueDate).isSame(month, 'month')).length,
    [events, month],
  );

  const todayKey = dayjs().format('YYYY-MM-DD');
  const dayEvents = byDay[selected] ?? [];

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  };

  const openEvent = (event: CalendarEvent) => {
    if (lecturer) {
      navigation.navigate('AssignmentManage', { courseId: event.courseId, assignmentId: event.id });
    } else {
      navigation.navigate('AssignmentSubmit', { courseId: event.courseId, assignmentId: event.id });
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
        }>
        <View>
          <AppText variant="h1">Lịch hạn nộp</AppText>
          <AppText variant="caption" secondary>
            {lecturer ? 'Hạn nộp bài tập của các lớp bạn giảng dạy' : 'Hạn nộp bài tập của tất cả lớp bạn tham gia'}
          </AppText>
        </View>

        <Card>
          <View style={styles.monthBar}>
            <IconButton icon={ChevronLeft} label="Tháng trước" onPress={() => setMonth(m => m.subtract(1, 'month'))} />
            <Pressable
              style={styles.flexCenter}
              onPress={() => {
                setMonth(dayjs().startOf('month'));
                setSelected(todayKey);
              }}
              accessibilityRole="button"
              accessibilityHint="Về tháng hiện tại">
              <AppText variant="h3">Tháng {month.format('MM/YYYY')}</AppText>
              <AppText variant="small" muted>
                {monthCount} hạn nộp
              </AppText>
            </Pressable>
            <IconButton icon={ChevronRight} label="Tháng sau" onPress={() => setMonth(m => m.add(1, 'month'))} />
          </View>
          <View style={styles.weekRow}>
            {WEEKDAYS.map(d => (
              <AppText key={d} variant="small" muted align="center" style={styles.cell}>
                {d}
              </AppText>
            ))}
          </View>
          <View style={styles.grid}>
            {cells.map(day => {
              const key = day.format('YYYY-MM-DD');
              const inMonth = day.isSame(month, 'month');
              const list = byDay[key] ?? [];
              const isSelected = key === selected;
              const isToday = key === todayKey;
              const tones = Array.from(new Set(list.map(e => e.tone))).slice(0, 3);
              return (
                <Pressable
                  key={key}
                  style={styles.cell}
                  onPress={() => {
                    setSelected(key);
                    if (!inMonth) {
                      setMonth(day.startOf('month'));
                    }
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`${day.format('DD/MM/YYYY')}${list.length ? `, ${list.length} hạn nộp` : ''}`}
                  accessibilityState={{ selected: isSelected }}>
                  <View style={[styles.day, isToday && styles.today, isSelected && styles.selected]}>
                    <AppText
                      variant={isSelected || isToday ? 'captionStrong' : 'caption'}
                      color={isSelected ? colors.textInverse : inMonth ? colors.text : colors.textMuted}>
                      {day.date()}
                    </AppText>
                  </View>
                  <View style={styles.dots}>
                    {tones.map(t => (
                      <View key={t} style={[styles.dot, { backgroundColor: toneColors[t].fg }]} />
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </Card>

        <View style={styles.dayHeader}>
          <AppText variant="h3">{dayjs(selected).format('dddd, DD/MM/YYYY')}</AppText>
          <Badge label={`${dayEvents.length} bài`} tone={dayEvents.length ? 'primary' : 'neutral'} />
        </View>

        {isLoading ? (
          <ListSkeleton rows={2} />
        ) : error ? (
          <ErrorState error={error} onRetry={refetch} compact />
        ) : dayEvents.length === 0 ? (
          <EmptyState
            compact
            icon={selected < todayKey ? CalendarX2 : CalendarCheck}
            title="Không có hạn nộp"
            description="Chọn ngày có chấm màu trên lịch để xem các bài tập đến hạn."
          />
        ) : (
          dayEvents.map(event => {
            const accent = courseAccent(event.courseCode);
            return (
              <Card key={event.id} onPress={() => openEvent(event)} accessibilityLabel={`${event.title}, ${event.status}`}>
                <View style={styles.eventTop}>
                  <View style={[styles.bar, { backgroundColor: accent }]} />
                  <View style={styles.flex}>
                    <AppText variant="captionStrong" color={accent}>
                      {event.courseCode} · {event.courseName}
                    </AppText>
                    <AppText variant="bodyStrong" numberOfLines={2}>
                      {event.title}
                    </AppText>
                    <View style={styles.eventMeta}>
                      <Clock size={13} color={colors.textMuted} />
                      <AppText variant="small" secondary>
                        Hạn {formatTime(event.dueDate)}
                      </AppText>
                      {event.detail ? (
                        <AppText variant="small" secondary>
                          · {event.detail}
                        </AppText>
                      ) : null}
                    </View>
                  </View>
                  <Badge label={event.status} tone={event.tone} />
                </View>
                {event.progress !== undefined ? (
                  <View style={styles.eventProgress}>
                    <ProgressBar value={event.progress} tone="success" height={6} />
                    <AppText variant="small" secondary>
                      {Math.round(event.progress * 100)}% đã nộp
                    </AppText>
                  </View>
                ) : null}
                {event.note ? (
                  <View style={styles.note}>
                    <AppText variant="small" muted>
                      Ghi chú
                    </AppText>
                    <AppText variant="caption" secondary numberOfLines={3}>
                      {event.note}
                    </AppText>
                  </View>
                ) : null}
              </Card>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl },
  flex: { flex: 1 },
  flexCenter: { flex: 1, alignItems: 'center' },
  monthBar: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  weekRow: { flexDirection: 'row', marginBottom: spacing.xs },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 3 },
  day: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  today: { borderWidth: 1.5, borderColor: colors.primary },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  dots: { flexDirection: 'row', gap: 3, height: 6, marginTop: 2 },
  dot: { width: 5, height: 5, borderRadius: 3 },
  dayHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.sm },
  eventTop: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  bar: { width: 4, alignSelf: 'stretch', borderRadius: radius.pill },
  eventMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, flexWrap: 'wrap' },
  eventProgress: { marginTop: spacing.sm, gap: 4 },
  note: { marginTop: spacing.sm, gap: 2, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.divider },
});
