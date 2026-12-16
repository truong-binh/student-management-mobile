import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Info, Lock, PencilLine, TriangleAlert } from 'lucide-react-native';
import { gradesApi } from '../../api/academic';
import { AppText } from '../../components/ui/AppText';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { Callout } from '../../components/ui/Blocks';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Divider, IconButton, Screen } from '../../components/ui/Layout';
import { Sheet } from '../../components/ui/Sheet';
import { ErrorState, LoadingView } from '../../components/ui/States';
import { TextField } from '../../components/ui/TextField';
import { ATTENDANCE_BAN_THRESHOLD, GRADE_COMPONENT_TYPES } from '../../constants';
import { qk, useCourse, useFinalGrade } from '../../hooks/queries';
import type { AppScreenProps } from '../../navigation/types';
import { colors, spacing } from '../../theme';
import type { FinalGradeComponent, GradeComponent } from '../../types/models';
import { formatScore, scoreLabel } from '../../utils/grade';
import { toast } from '../../utils/toast';

interface Row {
  componentId: string;
  name: string;
  type: GradeComponent['type'];
  weight: number;
  score: number | null;
}

/** GV xem/nhập điểm từng đầu điểm của một sinh viên (tương ứng modal nhập điểm ở tab Điểm của Web). */
export function StudentGradeScreen({ route, navigation }: AppScreenProps<'StudentGrade'>) {
  const { courseId, studentId, studentName, userCode } = route.params;
  const queryClient = useQueryClient();
  const course = useCourse(courseId);
  const grade = useFinalGrade(courseId, studentId);
  const [editing, setEditing] = useState<Row | null>(null);
  const [scoreText, setScoreText] = useState('');
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    navigation.setOptions({ title: studentName ?? 'Bảng điểm' });
  }, [studentName, navigation]);

  // Chưa có bản ghi điểm → dựng từ cấu trúc điểm của lớp.
  const rows: Row[] = grade.data
    ? grade.data.components.map((c: FinalGradeComponent) => ({ ...c, componentId: String(c.componentId) }))
    : (course.data?.gradeComponents ?? []).map(c => ({
        componentId: String(c._id ?? ''),
        name: c.name,
        type: c.type,
        weight: c.weight,
        score: null,
      }));

  const save = useMutation({
    mutationFn: ({ row, score }: { row: Row; score: number }) =>
      row.type === 'FINAL_EXAM'
        ? gradesApi.inputFinal(courseId, studentId, score)
        : gradesApi.inputComponent(courseId, studentId, row.componentId, score),
    onSuccess: async (_res, { row }) => {
      await queryClient.invalidateQueries({ queryKey: qk.finalGrade(courseId, studentId) });
      toast.success(`Đã lưu điểm ${row.name}`, 'Sinh viên sẽ nhận được thông báo nếu điểm thay đổi.');
      setEditing(null);
    },
    onError: e => toast.error(e, 'Lưu điểm thất bại'),
  });

  const submit = () => {
    if (!editing) {
      return;
    }
    const value = Number(scoreText.replace(',', '.'));
    if (!scoreText.trim() || Number.isNaN(value) || value < 0 || value > 10) {
      setError('Điểm phải là số từ 0 đến 10');
      return;
    }
    setError(undefined);
    save.mutate({ row: editing, score: value });
  };

  if (grade.isLoading || course.isLoading) {
    return <LoadingView />;
  }
  if (grade.error) {
    return <ErrorState error={grade.error} onRetry={() => grade.refetch()} />;
  }

  const completed = grade.data?.status === 'COMPLETED';
  const attendance = rows.find(r => r.type === 'ATTENDANCE');
  const banned = typeof attendance?.score === 'number' && attendance.score < ATTENDANCE_BAN_THRESHOLD;
  // Backend khóa đầu điểm thành phần (isLocked) khi đã có điểm Cuối kỳ hoặc SV bị cấm thi; điểm Cuối kỳ vẫn sửa được.
  const finalExam = rows.find(r => r.type === 'FINAL_EXAM');
  const locked = banned || (finalExam?.score !== null && finalExam?.score !== undefined);
  const label = scoreLabel(grade.data?.finalScore);

  return (
    <Screen refreshing={grade.isRefetching} onRefresh={() => grade.refetch()}>
      <Card>
        <View style={styles.head}>
          <Avatar name={studentName} size={44} />
          <View style={styles.flex}>
            <AppText variant="h3">{studentName ?? '—'}</AppText>
            <AppText variant="caption" secondary>
              {userCode} · {course.data?.courseCode}
            </AppText>
          </View>
        </View>
        <View style={styles.final}>
          <View>
            <AppText variant="caption" secondary>
              Điểm tổng kết
            </AppText>
            <AppText variant="display" color={completed ? colors.primary : colors.textMuted}>
              {completed ? formatScore(grade.data?.finalScore, 2) : '—'}
            </AppText>
          </View>
          <View style={styles.badges}>
            <Badge label={completed ? 'Đã hoàn thành' : 'Chưa đủ điểm'} tone={completed ? 'success' : 'info'} />
            {completed ? <Badge label={label.label} tone={label.tone} /> : null}
          </View>
        </View>
        {!completed && grade.data?.message ? (
          <AppText variant="caption" secondary>
            {grade.data.message}
          </AppText>
        ) : null}
        {!grade.data ? (
          <AppText variant="caption" secondary>
            Sinh viên chưa có bảng điểm — nhập một đầu điểm bất kỳ để tạo.
          </AppText>
        ) : null}
      </Card>

      {banned ? (
        <Callout tone="danger" icon={TriangleAlert} title="Sinh viên bị cấm thi">
          Điểm chuyên cần dưới {ATTENDANCE_BAN_THRESHOLD}: điểm cuối kỳ bị tính là 0 và bảng điểm bị khóa.
        </Callout>
      ) : null}

      <Card padded={false}>
        {rows.map((r, index) => {
          const auto = r.type === 'ATTENDANCE';
          return (
            <View key={r.componentId || r.name}>
              {index > 0 ? <Divider /> : null}
              <View style={styles.row}>
                <View style={styles.flex}>
                  <AppText variant="bodyStrong">{r.name}</AppText>
                  <AppText variant="small" muted>
                    {GRADE_COMPONENT_TYPES[r.type]} · {r.weight}%{auto ? ' · tự tính từ điểm danh' : ''}
                  </AppText>
                </View>
                <AppText variant="h3" color={r.score === null ? colors.textMuted : colors.text}>
                  {r.score === null || r.score === undefined ? '—' : formatScore(r.score)}
                </AppText>
                {!auto && locked && r.type !== 'FINAL_EXAM' ? (
                  <View style={styles.iconSpace} accessible accessibilityLabel={`${r.name}: đã khóa`}>
                    <Lock size={18} color={colors.textMuted} />
                  </View>
                ) : !auto ? (
                  <IconButton
                    icon={PencilLine}
                    label={`Nhập điểm ${r.name}`}
                    color={colors.primary}
                    onPress={() => {
                      setEditing(r);
                      setScoreText(r.score === null || r.score === undefined ? '' : String(r.score));
                      setError(undefined);
                    }}
                  />
                ) : (
                  <View style={styles.iconSpace} />
                )}
              </View>
            </View>
          );
        })}
      </Card>

      <Callout tone="info" icon={Info}>
        Bài tập: nếu chưa nhập tay sẽ lấy trung bình điểm các bài tập. Sau khi nhập điểm Cuối kỳ, các đầu điểm khác bị khóa
        (theo quy định của backend).
      </Callout>

      <Sheet
        visible={!!editing}
        onClose={() => setEditing(null)}
        title={editing ? `Nhập điểm: ${editing.name}` : ''}
        subtitle={editing?.type === 'FINAL_EXAM' ? 'Lưu điểm cuối kỳ sẽ khóa các đầu điểm khác.' : 'Thang điểm 10'}
        footer={<Button title="Lưu điểm" fullWidth loading={save.isPending} onPress={submit} />}>
        <TextField
          label="Điểm (0 – 10)"
          value={scoreText}
          onChangeText={t => {
            setScoreText(t);
            setError(undefined);
          }}
          keyboardType="decimal-pad"
          error={error}
          autoFocus
          onSubmitEditing={submit}
        />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  final: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: spacing.md },
  badges: { alignItems: 'flex-end', gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingLeft: spacing.lg, paddingRight: spacing.xs, paddingVertical: spacing.sm },
  iconSpace: { width: 44, alignItems: 'center', justifyContent: 'center' },
});
